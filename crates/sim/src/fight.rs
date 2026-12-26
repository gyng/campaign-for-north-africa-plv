//! Fights. Everyone sent at the same hex attacks it together, in rounds. [11.0 to 15.0]
use crate::air::Mission;
use crate::data::*;
use crate::events::{Rolled, What};
use crate::game::Game;
use crate::unit::*;

#[derive(Clone, Debug)]
pub struct Battle {
    pub hex: usize,
    /// The attacker.
    pub side: usize,
    /// Seconds to the next round.
    pub wait: f32,
    pub rounds: u32,
    /// The last difference, in steps. Above zero favours the attacker.
    pub edge: f32,
    /// What tipped the last round, and what each side has lost so far, in percent: attacker, defender.
    pub odds: Odds,
    pub hurt: [f32; 2],
    /// The dice of the last round, each from 0 to 1: how hard the attackers hit, how hard the defenders hit, and whether these
    /// stay. They have to go below `need`. Only for the eye: nothing reads them again.
    pub dice: [f32; 3],
    pub need: f32,
    live: bool,
}

/// What goes into a round, and what tips it. The client shows this before an attack too.
#[derive(Clone, Copy, Debug, Default)]
pub struct Odds {
    pub attack: f32,
    pub defence: f32,
    pub ground: f32,
    pub dug: f32,
    pub spirit: f32,
    pub size: f32,
    pub air: f32,
    pub total: f32,
    /// Strength before the other side's guns kept some of it out.
    pub raw: [f32; 2],
}

impl Game {
    pub(crate) fn fight(&mut self) {
        for b in &mut self.battles {
            b.live = false;
        }
        for u in 0..self.units.len() {
            let unit = &self.units[u];
            if unit.gone || unit.state != State::Attacking {
                continue;
            }
            // Nor does anybody attack without water. [52.51, 52.52]
            let dry = unit.stock[WATER] <= 0.0;
            if dry || unit.stock[AMMO] < unit.salvo() {
                let hex = unit.hex;
                self.units[u].halt();
                self.warn(u, if dry { What::NoWater } else { What::NoAmmo }, hex);
                continue;
            }
            let (hex, side) = (unit.goal.unwrap_or(unit.hex), unit.side);
            match self
                .battles
                .iter_mut()
                .find(|b| b.hex == hex && b.side == side)
            {
                Some(b) => b.live = true,
                None => self.battles.push(Battle {
                    hex,
                    side,
                    // Who breaks off and comes again gets no more rounds for it.
                    wait: (self.units[u].hot - 2.0).max(2.0),
                    rounds: 0,
                    edge: 0.0,
                    odds: Odds::default(),
                    hurt: [0.0; 2],
                    dice: [0.0; 3],
                    need: 0.0,
                    live: true,
                }),
            }
        }
        self.battles.retain(|b| b.live);
        for b in 0..self.battles.len() {
            self.battles[b].wait -= DT;
            if self.battles[b].wait <= 0.0 {
                self.battles[b].wait = rules().fight.round_secs;
                self.battles[b].rounds += 1;
                self.round(b);
            }
        }
    }

    fn attackers(&self, hex: usize, side: usize) -> Vec<usize> {
        let on = |u: &Unit| {
            !u.gone && u.side == side && u.state == State::Attacking && u.goal == Some(hex)
        };
        (0..self.units.len())
            .filter(|&u| on(&self.units[u]))
            .collect()
    }

    /// Guns next door join in. `guess` is for the other side, which counts what it has seen of them.
    fn barrage(&self, own: &[usize], side: usize, target: usize, guess: bool) -> f32 {
        let guns: f32 = (0..self.units.len())
            .filter(|&i| {
                let u = &self.units[i];
                // The other side knows neither where it went since, nor what it has left to fire.
                let at = if guess {
                    u.seen.map(|s| s.0)
                } else {
                    Some(u.hex)
                };
                let near = at.is_some_and(|h| self.map.grid.distance(h, target) <= 1);
                let loaded = guess || u.stock[AMMO] > 0.0;
                u.side == side && (near || !guess && own.contains(&i)) && loaded && u.can_act()
            })
            .map(|i| {
                let u = &self.units[i];
                let force = if guess { &u.glimpse } else { &u.force };
                force[GUNS]
            })
            .sum();
        let guns = guns + self.broadside(side, target) + self.ships_near(side, target);
        guns * rules().fight.gun_barrage
    }

    /// Those of an attack who find room for it, the strongest first.
    fn in_front(&self, from: &[usize], hex: usize) -> Vec<usize> {
        let quarter = self.quarter(hex).is_some();
        let front = if quarter {
            rules().streets.front
        } else {
            rules().fight.front
        };
        let mut list = from.to_vec();
        if front <= 0.0 {
            return list;
        }
        // Among houses the rested ones go in, and the tired ones wait behind and recover.
        let fresh = |u: &Unit| (1.0 + u.cohesion / 12.0).clamp(0.05, 1.0);
        let strength = |u: usize| {
            let unit = &self.units[u];
            unit.attack() * if quarter { fresh(unit) } else { 1.0 }
        };
        list.sort_by(|&a, &b| strength(b).total_cmp(&strength(a)).then(a.cmp(&b)));
        let mut room = front;
        list.retain(|&u| {
            let fits = self.units[u].size <= room;
            room -= if fits { self.units[u].size } else { 0.0 };
            fits
        });
        list
    }

    /// What really decides a round.
    pub fn odds(&self, from: &[usize], hex: usize, side: usize) -> Odds {
        self.weigh(from, hex, side, false)
    }
    /// What the attacker has to go by: it takes dummy tanks for real ones, and does not know of every minefield.
    pub fn forecast(&self, from: &[usize], hex: usize, side: usize) -> Odds {
        self.weigh(from, hex, side, true)
    }
    fn weigh(&self, from: &[usize], hex: usize, side: usize, guess: bool) -> Odds {
        let f = &rules().fight;
        let from = &self.in_front(from, hex)[..];
        if self.has_wild() {
            return self.aim_odds(from, hex);
        }
        let foe = self.units_on(hex, 1 - side);
        let sum = |list: &[usize], raw: fn(&Unit) -> f32| {
            list.iter().map(|&u| raw(&self.units[u])).sum::<f32>()
        };
        let stands: fn(&Unit) -> f32 = if guess { Unit::looks } else { Unit::defence };
        let (mut attack, mut defence) = (sum(from, Unit::attack), sum(&foe, stands).max(1.0));
        let quarter = self.quarter(hex);
        if let Some(t) = quarter {
            let on_foot = |u: &Unit| {
                let mut force = u.force;
                force[TANKS] = 0.0;
                u.attack_of(&force)
            };
            let men = sum(from, on_foot);
            attack = men + (attack - men) * self.tanks_in(t, from);
        }
        let raw = [attack / f.scale, defence / f.scale];
        let held =
            |fire: f32, raw: f32| 1.0 - (fire / (fire + raw * 1.5 + 1.0)).min(f.barrage_most);
        let (ours, theirs) = (
            self.barrage(from, side, hex, false),
            self.barrage(&foe, 1 - side, hex, guess),
        );
        let (a, d) = (attack * held(theirs, attack), defence * held(ours, defence));
        (attack, defence) = (a, d);
        let big = |list: &[usize]| list.iter().map(|&u| self.units[u].size).fold(0.0, f32::max);
        let ground = self.map.terrain[hex] as usize;
        let spirit = |list: &[usize], guess: bool, attacks: bool| {
            let all: f32 = list.iter().map(|&u| self.units[u].size).sum();
            let led = |u: usize| self.rommel == Some(u);
            list.iter()
                .map(|&u| {
                    let v = &self.units[u];
                    let own = if guess { v.morale } else { v.spirit(led(u)) };
                    (own + v.craft(ground, quarter.is_some(), attacks)) * v.size
                })
                .sum::<f32>()
                / all.max(0.1)
        };
        let town = self.map.town(hex).map_or(0.0, |t| self.map.towns[t].fort);
        let fort = if town > 0.0 { town + 1.0 } else { 0.0 };
        let fort = fort.max(self.walls(hex));
        // Mines before the defenders, or under the attackers. [26.24]
        let field = |h: usize| {
            if guess {
                self.known_mines(h, side)
            } else {
                self.mined(h, side)
            }
        };
        let mined = field(hex) || from.iter().any(|&u| field(self.units[u].hex));
        let mines = if mined { rules().works.screen } else { 0.0 };
        let dug = foe.iter().map(|&u| self.units[u].dug()).fold(0.0, f32::max);
        // Both sides' wings go where the fights are.
        let fights = self.battles.len().max(1) as f32;
        let mut o = Odds {
            attack: attack / f.scale,
            defence: defence / f.scale,
            ground: -self.course.shift(side, self.map.terrain[hex] as usize) - mines,
            dug: -dug.max(fort) - quarter.map_or(0.0, |t| self.cover(t, &foe)),
            spirit: spirit(from, false, true) - spirit(&foe, guess, false),
            size: ((big(from) - big(&foe)) * 0.5).clamp(-2.0, 2.0),
            air: (self.helping(side, hex) - self.helping(1 - side, hex)) * rules().air.strike
                / fights,
            total: 0.0,
            raw,
        };
        let double = if attack >= defence * 2.0 {
            f.double
        } else if defence >= attack * 2.0 {
            -f.double
        } else {
            0.0
        };
        o.size += double;
        o.total = o.attack - o.defence + o.ground + o.dug + o.spirit + o.size + o.air;
        o
    }

    /// Wings that help in the fights.
    fn helping(&self, side: usize, hex: usize) -> f32 {
        self.wings_at(side, Mission::Strike, hex) * (1.0 - self.hunting(side))
    }

    fn round(&mut self, b: usize) {
        let f = &rules().fight;
        let (hex, side) = (self.battles[b].hex, self.battles[b].side);
        let from = self.in_front(&self.attackers(hex, side), hex);
        let foe = self.units_on(hex, 1 - side);
        if from.is_empty() || foe.is_empty() {
            return;
        }
        if self.has_wild() {
            return self.volley(b, &from, &foe);
        }
        for &u in &foe {
            self.units[u].hot = f.round_secs + 2.0;
            // The first shots show what these are.
            if self.units[u].fake {
                self.unmask(u);
            }
        }
        let foe = self.units_on(hex, 1 - side);
        if foe.is_empty() {
            return;
        }
        // Those told to fall back are gone before the assault lands, if they can move. [13.0]
        if self.battles[b].rounds == 1 {
            let quick =
                |u: &Unit| u.stance == Stance::FallBack && (!u.wheels() || u.stock[FUEL] > 0.0);
            let leave: Vec<usize> = foe
                .iter()
                .copied()
                .filter(|&u| quick(&self.units[u]))
                .collect();
            for &u in &leave {
                self.fall_back(u, 2);
            }
            if leave.len() == foe.len() {
                return;
            }
        }
        let foe = self.units_on(hex, 1 - side);
        // Without a shot left, or badly shaken, they give up. [50.12, 15.88]
        for &u in &foe {
            let unit = &self.units[u];
            if unit.stock[AMMO] <= 0.0 || unit.cohesion <= rules().effort.yields {
                self.lose(u, What::Surrendered);
            }
        }
        let foe = self.units_on(hex, 1 - side);
        if foe.is_empty() {
            return;
        }
        let odds = self.odds(&from, hex, side);
        self.battles[b].edge = odds.total;
        self.battles[b].odds = odds;
        let guns = self.barrage(&from, side, hex, false) + 60.0 * self.helping(side, hex);
        self.batter(hex, guns);
        let quarter = self.quarter(hex);
        let streets = &rules().streets;
        let (mut harm, mut tire, mut trap) = (1.0, 1.0, 1.0);
        if let Some(t) = quarter {
            self.wreck(t, guns);
            (harm, tire) = (streets.harm, streets.tire);
            // Tanks without men beside them are easy to hit from a window.
            trap = 1.0 + streets.trap * (1.0 - self.tanks_in(t, &from));
        }

        // Anti-tank fire, both ways at once. [14.0]
        let fire =
            |g: &Game, list: &[usize]| list.iter().map(|&u| g.units[u].anti_tank()).sum::<f32>();
        let (ours, theirs) = (fire(self, &from), fire(self, &foe));
        self.shoot_tanks(&from, theirs * harm * trap);
        self.shoot_tanks(&foe, ours * harm);

        let luck = |g: &mut Game| {
            let roll = g.rng.unit();
            (roll, (0.5 + roll) * f.pace)
        };
        let hold = foe.iter().any(|&u| self.units[u].stance == Stance::Hold);
        let (theirs, luck_a) = luck(self);
        let hurt_a = curve(&f.steps, &f.attacker, odds.total) * luck_a * harm * self.eased(side);
        let (ours, luck_d) = luck(self);
        // Who was told to hold pays for it.
        let dear = if hold && odds.total > 0.0 {
            f.hold_loss
        } else {
            1.0
        };
        let hurt_d =
            curve(&f.steps, &f.defender, odds.total) * luck_d * dear * harm * self.eased(1 - side);
        let stay = self.rng.unit();
        let need = match quarter {
            Some(t) => self.push(t, side, odds.total, stay, hold) as u8 as f32,
            None => curve(&f.steps, &f.retreat, odds.total) * if hold { 0.35 } else { 1.0 },
        };
        let beaten = stay < need;
        self.battles[b].dice = [ours, theirs, stay];
        self.battles[b].need = need;
        for &u in &from {
            self.hurt(u, hurt_a, rules().effort.attack * tire);
        }
        for &u in &foe {
            self.hurt(u, hurt_d, rules().effort.defend * tire);
        }
        // Each round takes its share of what the one before has left.
        for (all, now) in self.battles[b].hurt.iter_mut().zip([hurt_a, hurt_d]) {
            *all = 100.0 - (100.0 - *all) * (1.0 - now / 100.0).max(0.0);
        }
        self.tell(What::Round, 2, hex, hurt_a, hurt_d);
        self.rolled.push(Rolled {
            hex,
            side,
            edge: odds.total,
            hurt: [hurt_a, hurt_d],
            dice: [ours, theirs, stay],
            need,
        });
        for &u in from.iter().chain(&foe) {
            self.units[u].learn(rules().grit.round);
            let (full, now) = (self.units[u].full_points(), self.units[u].points());
            if !self.units[u].gone && now < full * f.shell {
                self.lose(u, What::Destroyed);
            }
        }
        if beaten {
            for u in self.units_on(hex, 1 - side) {
                self.units[u].cohesion -= f.retreat_cost;
                let far = match quarter {
                    Some(_) => 1,
                    None if odds.total > 8.0 => 3,
                    None => 2,
                };
                self.fall_back(u, far);
            }
        }
        if !self.enemy_on(hex, side) {
            for u in from {
                let unit = &mut self.units[u];
                unit.cohesion = (unit.cohesion + rules().effort.win).min(rules().effort.best);
                unit.learn(rules().grit.win);
            }
        }
    }

    fn shoot_tanks(&mut self, list: &[usize], fire: f32) {
        let all: f32 = list.iter().map(|&u| self.units[u].force[TANKS]).sum();
        if all <= 0.0 {
            return;
        }
        for &u in list {
            let unit = &mut self.units[u];
            let armour = rules().tanks[unit.tank].armour;
            let share = unit.force[TANKS] / all;
            let lost = (fire * share * rules().fight.tank_kill * 5.0 / (armour + 3.0))
                .min(unit.force[TANKS] * 0.4);
            unit.force[TANKS] -= lost;
            // Some can be towed away and mended.
            unit.broken += lost * 0.4;
        }
    }

    /// The share of its losses in a round that a side has with its handicap.
    fn eased(&self, side: usize) -> f32 {
        if self.helped(side) {
            1.0 - rules().handicap.losses
        } else {
            1.0
        }
    }

    /// Losses in percent, and the effort and shells of a round.
    fn hurt(&mut self, u: usize, percent: f32, effort: f32) {
        let unit = &mut self.units[u];
        let salvo = unit.salvo();
        let part = percent / 100.0;
        let men = unit.force[MEN];
        for (i, weight) in [1.0, 0.4, 0.5, 0.8, 0.8].into_iter().enumerate() {
            unit.force[i] *= 1.0 - (part * weight).min(0.9);
        }
        unit.spend(effort);
        unit.stock[AMMO] = (unit.stock[AMMO] - salvo).max(0.0);
        unit.hot = rules().fight.round_secs + 2.0;
        // Heavy losses in one round shake a unit. [6.21]
        if percent > 12.0 {
            unit.cohesion -= 3.0;
        }
        let lost = men - unit.force[MEN];
        self.dust_off(u, lost);
    }

    /// Away from the enemy and towards supply, a hex at a time. With nowhere to go it is badly hurt.
    pub(crate) fn fall_back(&mut self, u: usize, hexes: usize) {
        let start = self.units[u].hex;
        let side = self.units[u].side;
        let mut at = start;
        for _ in 0..hexes {
            let gait = self.units[u].gait();
            let next = self
                .map
                .grid
                .around(at)
                .into_iter()
                .flatten()
                .filter(|&n| {
                    n != start
                        && crate::march::step_cost(self, gait, at, n).is_some()
                        && !self.enemy_on(n, side)
                        && !self.barred(n, side)
                })
                .map(|n| {
                    let foes = self
                        .map
                        .grid
                        .around(n)
                        .iter()
                        .flatten()
                        .filter(|&&m| self.enemy_on(m, side))
                        .count();
                    let crowd = if self.room(n, side, self.units[u].size, u) {
                        0.0
                    } else {
                        4.0
                    };
                    let way = crate::march::step_cost(self, gait, at, n).map_or(9.0, |c| c.0);
                    (
                        n,
                        foes as f32 * 5.0 + crowd + way * 0.4 + self.home[side][n] * 0.8,
                    )
                })
                .min_by(|a, b| a.1.total_cmp(&b.1).then(a.0.cmp(&b.0)));
            match next {
                Some((n, _)) => at = n,
                None => break,
            }
        }
        if at == start {
            let unit = &mut self.units[u];
            unit.cohesion -= 8.0;
            for v in &mut unit.force {
                *v *= 0.75;
            }
            return;
        }
        let unit = &mut self.units[u];
        unit.halt();
        unit.hex = at;
        unit.from = start;
        unit.slide = 2.0;
        unit.still = 0.0;
        // The broken-down tanks stay behind.
        unit.broken *= 0.3;
        self.tell(What::Retreat, 2, start, u as f32, side as f32);
        self.enter(u);
    }

    pub(crate) fn lose(&mut self, u: usize, how: What) {
        let (hex, side) = (self.units[u].hex, self.units[u].side);
        self.units[u].gone = true;
        self.units[u].halt();
        if self.rommel == Some(u) {
            self.rommel = None;
        }
        self.fallen[side] += self.units[u].full_points();
        if how == What::Surrendered {
            self.capture(u);
        }
        self.mourn(u);
        self.tell(how, 2, hex, u as f32, side as f32);
    }
}
