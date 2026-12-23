//! The computer's general. It sees what its side sees and gives orders through `command`, like a player.
use crate::command::Command;
use crate::data::*;
use crate::game::Game;
use crate::unit::*;

#[derive(Default, Clone)]
pub struct Plans {
    /// Tick before which each unit is left to get on with its last order.
    busy: Vec<u32>,
    /// Whether each side is going forward now, and the stage in which it last changed its mind. See `build`.
    ahead: [bool; 2],
    since: [u32; 2],
}

/// An enemy as this side knows it.
struct Foe {
    id: usize,
    hex: usize,
    attack: f32,
    defence: f32,
}

const NEAR: i32 = 3;
/// Edge, in steps, that makes an attack worth it, and the one that calls it off.
const GOOD: f32 = 1.0;
const POOR: f32 = -2.5;
/// Hexes further off that a unit counts as, for a town that its orders do not name.
const ORDERS: f32 = 40.0;

impl Game {
    pub(crate) fn think(&mut self, side: usize) {
        self.plans.busy.resize(self.units.len(), 0);
        // A player's units only listen to it if they were left to it.
        let whole = self.computer[side] && self.scene().computer;
        let leads = |u: &Unit| u.side == side && u.can_act() && (whole || u.delegated);
        let mine: Vec<usize> = (0..self.units.len())
            .filter(|&u| leads(&self.units[u]))
            .collect();
        if mine.is_empty() {
            return;
        }
        let foes: Vec<Foe> = (0..self.units.len())
            .filter_map(|id| {
                let u = &self.units[id];
                let (hex, when) = u.seen.filter(|_| !u.gone && u.side != side)?;
                // Old news counts for less.
                let fresh = if self.tick - when < 600 { 1.0 } else { 0.6 };
                Some(Foe {
                    id,
                    hex,
                    attack: u.attack() * fresh,
                    defence: u.defence() * fresh,
                })
            })
            .collect();
        if whole {
            self.make_up_mind(side);
        }
        let posts = self.posts(side, &mine, &foes);
        self.strike(side, &mine, &posts, &foes);
        for (&u, post) in mine.iter().zip(posts) {
            if self.plans.busy[u] <= self.tick {
                self.direct(side, u, post, &foes);
            }
        }
        if side == 0 && whole && self.has_leader() {
            // Rommel goes where the strongest attack is.
            let best = mine.iter().copied().max_by(|&a, &b| {
                let worth = |u: usize| {
                    let unit = &self.units[u];
                    unit.attack()
                        * if unit.state == State::Attacking {
                            2.0
                        } else {
                            1.0
                        }
                };
                worth(a).total_cmp(&worth(b))
            });
            if let Some(unit) = best.filter(|&u| self.rommel != Some(u)) {
                let _ = self.command(side, Command::Lead { unit });
            }
        }
    }

    /// The town that a unit's orders name, if it has any.
    fn aim(&self, u: usize) -> Option<usize> {
        rules().units[self.units[u].row].aim
    }

    /// In a long war a side builds up, goes forward until it is worn out or out of breath, and builds up again.
    fn make_up_mind(&mut self, side: usize) {
        let s = self.scene();
        if s.build[side] == 0 {
            return;
        }
        let (mut have, mut full) = (0.0, 0.0);
        for u in self.units.iter().filter(|u| !u.gone && u.side == side) {
            have += u.points();
            full += u.full_points();
        }
        let fit = have / full.max(0.1);
        let ahead = self.plans.ahead[side];
        let stages = self.stage() - self.plans.since[side];
        let turn = if ahead {
            stages >= s.drive[side] || fit < s.fit[1]
        } else {
            stages >= s.build[side] && fit >= s.fit[0]
        };
        if turn {
            self.plans.ahead[side] = !ahead;
            self.plans.since[side] = self.stage();
        }
    }
    fn builds_up(&self, side: usize) -> bool {
        self.scene().build[side] > 0 && self.computer[side] && !self.plans.ahead[side]
    }

    /// Where each unit should be when there is nothing more urgent: a town to hold or a town to take.
    fn posts(&self, side: usize, mine: &[usize], foes: &[Foe]) -> Vec<usize> {
        let grid = &self.map.grid;
        let far = |a: usize, b: usize| grid.distance(a, b) as f32;
        let towns: Vec<usize> = (0..self.map.towns.len())
            .filter(|&t| self.map.towns[t].worth > 0.0)
            .collect();
        let mut post = vec![usize::MAX; mine.len()];
        let enemy_town = |h: usize| {
            let near = towns
                .iter()
                .filter(|&&t| self.owner[t] != side)
                .map(|&t| far(self.map.towns[t].hex, h));
            near.fold(f32::MAX, f32::min)
        };
        // First the towns that matter and could be next.
        let mut hold: Vec<(usize, f32)> = towns
            .iter()
            .filter(|&&t| self.owner[t] == side && self.map.towns[t].worth >= 4.0)
            .map(|&t| {
                let hex = self.map.towns[t].hex;
                let threat: f32 = foes
                    .iter()
                    .filter(|f| far(f.hex, hex) < 14.0)
                    .map(|f| f.attack)
                    .sum();
                let near = (1.0 - enemy_town(hex) / 45.0).max(0.0);
                let worth = self.map.towns[t].worth;
                // The places that decide the war are never left empty.
                let least = if worth >= 8.0 && enemy_town(hex) < 60.0 {
                    rules().command.garrison
                } else {
                    0.0
                };
                (
                    t,
                    ((threat * 1.1 + 45.0 * near) * (worth / 10.0).max(0.4)).max(least),
                )
            })
            .filter(|&(_, need)| need > 8.0)
            .collect();
        hold.sort_by(|a, b| {
            let worth = |t: usize| self.map.towns[t].worth;
            worth(b.0).total_cmp(&worth(a.0)).then(a.0.cmp(&b.0))
        });
        for (t, need) in hold {
            let hex = self.map.towns[t].hex;
            let mut left = need;
            // Infantry holds towns. Tanks only come if they are all there is.
            let mut order: Vec<usize> =
                (0..mine.len()).filter(|&i| post[i] == usize::MAX).collect();
            let slow = |i: usize| {
                if self.units[mine[i]].arm == Arm::Foot {
                    0.0
                } else {
                    18.0
                }
            };
            // Whoever has orders for another town is not called away from them.
            order.retain(|&i| self.aim(mine[i]).is_none_or(|a| a == t));
            let sent = |i: usize| {
                if self.aim(mine[i]) == Some(t) {
                    0.0
                } else {
                    ORDERS
                }
            };
            order.sort_by(|&a, &b| {
                let cost = |i: usize| far(self.units[mine[i]].hex, hex) + slow(i) + sent(i);
                cost(a).total_cmp(&cost(b)).then(a.cmp(&b))
            });
            for i in order {
                if left <= 0.0 {
                    break;
                }
                post[i] = hex;
                left -= self.units[mine[i]].defence();
            }
        }
        // A side that sits tight keeps the rest where they stand. They still hit whoever comes close.
        if self.stage() < self.scene().sit[side] {
            for (p, &u) in post.iter_mut().zip(mine) {
                if *p == usize::MAX {
                    *p = self.units[u].hex;
                }
            }
            return post;
        }
        // The rest go for the best town the enemy has.
        let free: f32 = (0..mine.len())
            .filter(|&i| post[i] == usize::MAX)
            .map(|i| self.units[mine[i]].attack())
            .sum();
        for i in 0..mine.len() {
            if post[i] != usize::MAX {
                continue;
            }
            let hex = self.units[mine[i]].hex;
            let target = towns
                .iter()
                .filter(|&&t| self.owner[t] != side)
                .map(|&t| {
                    let at = self.map.towns[t].hex;
                    let guard: f32 = foes
                        .iter()
                        .filter(|f| far(f.hex, at) <= 2.0)
                        .map(|f| f.defence)
                        .sum();
                    let safe = if free > guard * 1.3 { 1.0 } else { 0.25 };
                    let sent = if self.aim(mine[i]) == Some(t) {
                        4.0
                    } else {
                        1.0
                    };
                    (
                        at,
                        (self.map.towns[t].worth + 1.0) * safe * sent / (8.0 + far(hex, at)),
                    )
                })
                .max_by(|a, b| a.1.total_cmp(&b.1).then(b.0.cmp(&a.0)));
            post[i] = target.map_or(hex, |t| t.0);
        }
        // Too weak to go on: stand at the most forward town of our own.
        let known: f32 = foes.iter().map(|f| f.attack).sum();
        if self.builds_up(side) || free < known * rules().command.nerve[side] {
            let line = towns
                .iter()
                .filter(|&&t| self.owner[t] == side)
                .map(|&t| self.map.towns[t].hex)
                .filter(|&h| foes.iter().all(|f| far(f.hex, h) > 5.0))
                .min_by(|&a, &b| enemy_town(a).total_cmp(&enemy_town(b)).then(a.cmp(&b)));
            for (i, p) in post.iter_mut().enumerate() {
                if self.map.town(*p).is_none_or(|t| self.owner[t] != side) {
                    *p = line.unwrap_or(self.units[mine[i]].hex);
                }
            }
        }
        post
    }

    /// Looks for an enemy that the units close by could beat together.
    fn strike(&mut self, side: usize, mine: &[usize], posts: &[usize], foes: &[Foe]) {
        for f in foes {
            if !self.known[side][f.hex] || self.units[f.id].gone {
                continue;
            }
            let ready: Vec<usize> = mine
                .iter()
                .zip(posts)
                .filter(|&(&u, &post)| !self.guards(u, post))
                .map(|(&u, _)| u)
                .filter(|&u| {
                    let unit = &self.units[u];
                    self.map.grid.distance(unit.hex, f.hex) <= NEAR
                        && unit.has(AMMO) > 0.35
                        && (!unit.wheels() || unit.has(FUEL) > 0.15)
                        && unit.cohesion > -9.0
                        && unit.points() > unit.full_points() * 0.35
                })
                .collect();
            if ready.is_empty() || self.odds(&ready, f.hex, side).total < GOOD {
                continue;
            }
            for u in ready {
                if self.units[u].goal != Some(f.hex) && self.plans.busy[u] <= self.tick {
                    let _ = self.command(
                        side,
                        Command::Pace {
                            unit: u,
                            pace: Pace::March,
                        },
                    );
                    if self
                        .command(side, Command::Move { unit: u, to: f.hex })
                        .is_ok()
                    {
                        self.plans.busy[u] = self.tick + 150;
                    }
                }
            }
        }
    }

    /// A garrison that is where it should be stays there, however good the chance looks.
    fn guards(&self, u: usize, post: usize) -> bool {
        let unit = &self.units[u];
        let town = self
            .map
            .town(unit.hex)
            .filter(|&t| self.map.towns[t].worth >= 4.0);
        unit.hex == post && town.is_some_and(|t| self.owner[t] == unit.side)
    }

    fn direct(&mut self, side: usize, u: usize, post: usize, foes: &[Foe]) {
        let grid = self.map.grid;
        let unit = &self.units[u];
        let hex = unit.hex;
        let close = |far: i32| {
            foes.iter()
                .filter(move |f| grid.distance(f.hex, hex) <= far)
        };
        if unit.state == State::Attacking {
            let target = unit.goal.unwrap_or(hex);
            let with: Vec<usize> = (0..self.units.len())
                .filter(|&o| {
                    self.units[o].side == side
                        && self.units[o].goal == Some(target)
                        && !self.units[o].gone
                })
                .collect();
            if self.odds(&with, target, side).total < POOR
                || unit.has(AMMO) < 0.2
                || unit.cohesion < -14.0
            {
                let _ = self.command(side, Command::Halt { unit: u });
                self.plans.busy[u] = self.tick + 100;
            }
            return;
        }
        let danger: f32 = close(NEAR).map(|f| f.attack).sum();
        let friends: f32 = (0..self.units.len())
            .filter(|&o| {
                let o = &self.units[o];
                !o.gone && o.side == side && grid.distance(o.hex, hex) <= 1
            })
            .map(|o| self.units[o].defence())
            .sum();
        let town = self.map.town(hex);
        let fort = town.map_or(0.0, |t| self.map.towns[t].fort);
        let tired = unit.cohesion < -10.0
            || unit.has(AMMO) < 0.25
            || unit.points() < unit.full_points() * 0.3;
        let must_stay =
            town.is_some_and(|t| self.map.towns[t].worth >= 5.0) || hex == post && fort > 0.0;
        let beaten = danger > friends * (1.25 + fort * 0.8);
        if danger > 0.0 && (beaten || tired) && !must_stay {
            // Back to the next town that is out of trouble.
            let home = &self.home[side];
            let anywhere = self.scene().towns.is_empty();
            let back = (0..self.map.towns.len())
                .filter(|&t| self.owner[t] == side && (anywhere || self.map.towns[t].worth > 0.0))
                .map(|t| self.map.towns[t].hex)
                .filter(|&h| {
                    home[h] < home[hex] - 5.0 && foes.iter().all(|f| grid.distance(f.hex, h) > 5)
                })
                .min_by(|&a, &b| {
                    grid.distance(a, hex)
                        .cmp(&grid.distance(b, hex))
                        .then(a.cmp(&b))
                });
            let to = if self.home[side][post] < self.home[side][hex] {
                Some(post)
            } else {
                back
            };
            if let Some(to) = to {
                let near = close(1).next().is_some();
                let pace = if near && unit.cohesion > -12.0 {
                    Pace::Push
                } else {
                    Pace::March
                };
                let _ = self.command(side, Command::Pace { unit: u, pace });
                let _ = self.command(side, Command::Move { unit: u, to });
                self.plans.busy[u] = self.tick + 120;
                return;
            }
        }
        let stance = if must_stay {
            Stance::Hold
        } else {
            Stance::Delay
        };
        if unit.stance != stance {
            let _ = self.command(side, Command::Stance { unit: u, stance });
        }
        let unit = &self.units[u];
        let short = unit.has(AMMO) < 0.5
            || (unit.wheels() && unit.has(FUEL) < 0.35)
            || unit.has(STORES) < 0.2;
        if tired || (short && unit.dump.is_some()) {
            if unit.goal.is_some() && danger <= 0.0 {
                let _ = self.command(side, Command::Halt { unit: u });
            }
            return;
        }
        let going = unit.goal.or(unit.order.map(|o| o.to));
        // Close enough is good enough when the place is full.
        let there =
            hex == post || (grid.distance(hex, post) <= 1 && !self.room(post, side, unit.size, u));
        if there || going == Some(post) {
            return;
        }
        // Do not walk up to a town that is too strong. Wait two hexes off for the others.
        let guard: f32 = foes
            .iter()
            .filter(|f| f.hex == post)
            .map(|f| f.defence)
            .sum();
        if guard > 0.0 && grid.distance(hex, post) <= 2 {
            return;
        }
        let to = if guard > 0.0 {
            self.beside(post, hex)
        } else {
            post
        };
        let _ = self.command(
            side,
            Command::Pace {
                unit: u,
                pace: Pace::March,
            },
        );
        let _ = self.command(side, Command::Move { unit: u, to });
        self.plans.busy[u] = self.tick + 200;
    }

    /// A land hex two away from a place, on our side of it.
    fn beside(&self, place: usize, from: usize) -> usize {
        let grid = &self.map.grid;
        let ring = grid
            .around(place)
            .into_iter()
            .flatten()
            .flat_map(|h| grid.around(h))
            .flatten();
        ring.filter(|&h| self.map.is_land(h) && grid.distance(h, place) == 2)
            .min_by_key(|&h| (grid.distance(h, from), h))
            .unwrap_or(from)
    }
}
