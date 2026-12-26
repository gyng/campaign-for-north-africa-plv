//! Events: what a campaign's data has happen when something else has. Each has conditions that must all hold, and then does
//! its work once. See `[event]` in `rules.toml` for the words. The computer and the player get the same ones. new
use crate::air::{Mission, JOBS, MISSIONS};
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::rng::Rng;
use crate::unit::{State, Unit, MEN};

/// One condition.
#[derive(Clone, Debug)]
pub enum Term {
    /// A stage has come. Half of one is 0.5.
    Stage(f32),
    /// A side holds all of these towns.
    Holds(usize, Vec<usize>),
    /// A side does not hold all of them any more.
    Lost(usize, Vec<usize>),
    /// Somebody of a side is within so many hexes of a town.
    Near(usize, usize, i32),
    /// A unit that was there is no more. It is a row of `Rules::units`.
    Gone(usize),
    /// A side has lost this share of all that has come.
    Beaten(usize, f32),
    /// Another event has happened, at least so many stages ago. It is a row of `Rules::happenings`.
    After(usize, f32),
    /// Another event has not happened.
    Without(usize),
    /// A side has so many wings on a job, after what the enemy's cover and the weather take off them.
    Wings(usize, Mission, f32),
    /// So many of these units are lost, broken, shut in by the enemy, or below half of their strength. They are rows of
    /// `Rules::units`.
    Down(usize, Vec<usize>),
    /// At least this share of all the wheat is left. See `wild.rs`.
    Wheat(f32),
    /// Ships have taken at least so many points of a side's men away. See `take_away`.
    Away(usize, f32),
    /// True in this share of all wars, and settled when a war begins. The number stands for a name, and the same name always
    /// has the same luck in one war.
    Chance(u32, f32),
    /// So much of the people is for a side. See `loyalty.rs`.
    Loyal(usize, f32),
    /// So much is left of the patience at home.
    Patience(f32),
    /// The opposite of another condition.
    Not(Box<Term>),
}

/// One thing that it does.
#[derive(Clone, Debug)]
pub enum Act {
    /// So many wings from now on.
    Wings(usize, usize),
    /// Truck points, once.
    Trucks(usize, f32),
    /// Truck points in every stage from now on.
    TrucksNew(usize, f32),
    /// The share of its usual supplies that comes in from outside.
    Inflow(usize, f32),
    /// The computer only holds what it has, for so many stages.
    Rest(usize, u32),
    /// Units that wait for this may come.
    Send(Vec<usize>),
    /// Units go home at once.
    Recall(Vec<usize>),
    /// No road, bridge or railway at a place, for so many stages.
    Break(String, f32),
    Mend(String),
    /// Points of helicopters more, or fewer.
    Helis(usize, f32),
    /// A side's units at a place, or next to it, lose this share of their men.
    Harm(usize, String, f32),
    /// A squadron, a row of `Rules::squadrons`, loses this share of what it can take.
    Hit(usize, f32),
    /// A port works at the first of these levels, and can be mended up to the second.
    Port(usize, f32, f32),
    /// Attacks of a side over one kind of ground lose so many columns less. The kind is a row of `Rules::terrain`.
    Ease(usize, usize, f32),
    /// Vehicles of both sides cross one kind of ground off the roads for so much effort from now on, as with boats over a river.
    /// The kind is a row of `Rules::terrain`.
    Ford(usize, f32),
    /// New orders for a unit that the computer leads: the first of these towns that its side does not hold, and then the next.
    Aim(usize, Vec<usize>),
    /// Towns whose wells and taps give nothing any more, nor do dumps there get new water.
    Dry(Vec<usize>),
    /// At least this share of the houses in these towns lies in ruins.
    Ruin(f32, Vec<usize>),
    /// A share of the people in every district turns to the first side, or from it.
    Sway(f32),
    /// Patience at home that is won, or lost.
    Patience(f32),
    /// Points of air defence more. It counts only in an air war. See `bombing.rs`.
    Flak(usize, f32),
    /// From now on ships take so many points of a side's men away from a town in a stage. 0 ends it.
    Take(usize, usize, f32),
}

#[derive(Clone, Debug)]
pub struct EventRow {
    pub key: String,
    /// A row of the theatre's own campaigns.
    pub scenario: usize,
    /// All of these, and of each at least one.
    pub when: Vec<Vec<Term>>,
    pub acts: Vec<Act>,
    /// What both sides are told, or nothing.
    pub tell: String,
    /// Its headline in a newspaper.
    pub head: String,
    /// A place for the news. Empty is nowhere.
    pub at: String,
    /// The side that likes to hear it, or 2.
    pub good: usize,
}

/// What the names in an event stand for.
pub struct Names<'a> {
    pub town: Find<'a>,
    pub unit: Find<'a>,
    pub event: Find<'a>,
    pub squadron: Find<'a>,
}
/// Finds the row of a name.
pub type Find<'a> = Box<dyn Fn(&str) -> Option<usize> + 'a>;

fn number<T: std::str::FromStr>(word: Option<&&str>) -> Option<T> {
    word.and_then(|w| w.parse().ok())
}
fn side(word: Option<&&str>) -> Option<usize> {
    number(word).filter(|&s: &usize| s < 2)
}
/// All of a list, or nothing if one is unknown or there is none.
fn all(words: &[&str], find: &dyn Fn(&str) -> Option<usize>) -> Option<Vec<usize>> {
    let list: Option<Vec<usize>> = words.iter().map(|w| find(w)).collect();
    list.filter(|l| !l.is_empty())
}

impl Term {
    /// Reads conditions of which one has to be true, with " or " between them.
    pub(crate) fn any(line: &str, names: &Names) -> Result<Vec<Term>, String> {
        let one = |part: &str| Term::read(part, names).ok_or(part.to_string());
        line.split(" or ").map(one).collect()
    }
    fn read(text: &str, names: &Names) -> Option<Term> {
        if let Some(other) = text.strip_prefix("not ") {
            return Term::read(other, names).map(|t| Term::Not(Box::new(t)));
        }
        let words: Vec<&str> = text.split_whitespace().collect();
        let (&what, rest) = words.split_first()?;
        let many = rest.get(1..).unwrap_or_default();
        let (term, takes) = match what {
            "stage" => (Term::Stage(number(rest.first())?), 1),
            "holds" => (
                Term::Holds(side(rest.first())?, all(many, &names.town)?),
                rest.len(),
            ),
            "lost" => (
                Term::Lost(side(rest.first())?, all(many, &names.town)?),
                rest.len(),
            ),
            "near" => {
                let town = (names.town)(rest.get(1)?)?;
                (
                    Term::Near(side(rest.first())?, town, number(rest.get(2))?),
                    3,
                )
            }
            "gone" => (Term::Gone((names.unit)(rest.first()?)?), 1),
            "beaten" => (Term::Beaten(side(rest.first())?, number(rest.get(1))?), 2),
            "after" => {
                let event = (names.event)(rest.first()?)?;
                let ago = rest.get(1).map_or(Some(0.0), |n| n.parse().ok())?;
                (Term::After(event, ago), rest.len().min(2))
            }
            "chance" => {
                let name = rest.first()?.bytes();
                let name = name.fold(7, |h: u32, b| h.wrapping_mul(31).wrapping_add(b.into()));
                (Term::Chance(name, number(rest.get(1))?), 2)
            }
            "without" => (Term::Without((names.event)(rest.first()?)?), 1),
            "wings" => {
                let job = |n: &&str| MISSIONS.iter().position(|m| m.eq_ignore_ascii_case(n));
                let job = JOBS[rest.get(1).and_then(job)?];
                (
                    Term::Wings(side(rest.first())?, job, number(rest.get(2))?),
                    3,
                )
            }
            "away" => (Term::Away(side(rest.first())?, number(rest.get(1))?), 2),
            "loyal" => (Term::Loyal(side(rest.first())?, number(rest.get(1))?), 2),
            "patience" => (Term::Patience(number(rest.first())?), 1),
            "wheat" => (Term::Wheat(number(rest.first())?), 1),
            "down" => (
                Term::Down(number(rest.first())?, all(many, &names.unit)?),
                rest.len(),
            ),
            _ => return None,
        };
        (rest.len() == takes).then_some(term)
    }
}
impl Act {
    fn read(text: &str, names: &Names) -> Option<Act> {
        let words: Vec<&str> = text.split_whitespace().collect();
        let (&what, rest) = words.split_first()?;
        let many = rest.get(1..).unwrap_or_default();
        let place =
            |w: &&str| (w.starts_with('@') || (names.town)(w).is_some()).then(|| w.to_string());
        let (of, much) = (side(rest.first()), rest.get(1));
        let (act, takes) = match what {
            "wings" => (Act::Wings(of?, number(much)?), 2),
            "trucks" => (Act::Trucks(of?, number(much)?), 2),
            "trucks_new" => (Act::TrucksNew(of?, number(much)?), 2),
            "inflow" => (Act::Inflow(of?, number(much)?), 2),
            "rest" => (Act::Rest(of?, number(much)?), 2),
            "send" => (Act::Send(all(rest, &names.unit)?), rest.len()),
            "recall" => (Act::Recall(all(rest, &names.unit)?), rest.len()),
            "break" => (Act::Break(place(rest.first()?)?, number(much)?), 2),
            "mend" => (Act::Mend(place(rest.first()?)?), 1),
            "helis" => (Act::Helis(of?, number(much)?), 2),
            "harm" => (Act::Harm(of?, place(much?)?, number(rest.get(2))?), 3),
            "hit" => (Act::Hit((names.squadron)(rest.first()?)?, number(much)?), 2),
            "port" => {
                let town = (names.town)(rest.first()?)?;
                (Act::Port(town, number(much)?, number(rest.get(2))?), 3)
            }
            "ease" => {
                let ground = TERRAINS.iter().position(|t| Some(t) == much)?;
                (Act::Ease(of?, ground, number(rest.get(2))?), 3)
            }
            "going" => {
                let ground = TERRAINS.iter().position(|t| Some(t) == rest.first())?;
                (Act::Ford(ground, number(much)?), 2)
            }
            "aim" => {
                let towns = Some(all(many, &names.town)?).filter(|t| !t.is_empty())?;
                (Act::Aim((names.unit)(rest.first()?)?, towns), rest.len())
            }
            "dry" => (Act::Dry(all(rest, &names.town)?), rest.len()),
            "ruin" => {
                let share = number(rest.first()).filter(|s| (0.0..=1.0).contains(s))?;
                (Act::Ruin(share, all(&rest[1..], &names.town)?), rest.len())
            }
            "sway" => (Act::Sway(number(rest.first())?), 1),
            "patience" => (Act::Patience(number(rest.first())?), 1),
            "flak" => (Act::Flak(of?, number(much)?), 2),
            "take" => {
                let town = (names.town)(much?)?;
                (Act::Take(of?, town, number(rest.get(2))?), 3)
            }
            _ => return None,
        };
        (rest.len() == takes).then_some(act)
    }
}
impl EventRow {
    pub(crate) fn read(
        t: &Table,
        scenario: usize,
        key: String,
        names: &Names,
    ) -> Result<Self, String> {
        let bad = |line: &str, what: &str| format!("[event {key}] `{line}` is not {what}");
        let when = t.get::<Vec<String>>("when")?.into_iter();
        let when =
            when.map(|line| Term::any(&line, names).map_err(|part| bad(&part, "a condition")));
        let when: Vec<Vec<Term>> = when.collect::<Result<_, String>>()?;
        let acts = t.get::<Vec<String>>("does")?.into_iter();
        let acts = acts.map(|line| Act::read(&line, names).ok_or(bad(&line, "something to do")));
        let acts = acts.collect::<Result<_, String>>()?;
        if when.is_empty() {
            return Err(format!("[event {key}] has no conditions"));
        }
        let at: String = t.get("at")?;
        if !at.is_empty() && !at.starts_with('@') && (names.town)(&at).is_none() {
            return Err(bad(&at, "a place"));
        }
        let row = Self {
            scenario,
            when,
            acts,
            tell: t.get("tell")?,
            head: t.get("head")?,
            at,
            good: t.get("good")?,
            key,
        };
        t.done()?;
        Ok(row)
    }
}

/// What the events of a war have changed so far.
#[derive(Clone, Debug)]
pub struct Course {
    /// For each row of `Rules::happenings`, whether it has happened.
    pub done: Vec<bool>,
    /// The stage in which each of them did, with its part.
    pub since: Vec<f32>,
    /// What this war was begun with, for `Term::Chance`.
    pub luck: u32,
    pub wings: [usize; 2],
    pub trucks_new: [f32; 2],
    pub inflow: [f32; 2],
    /// Points of helicopters that each side has now.
    pub helis: [f32; 2],
    /// Points of wounded men that they have flown out in all, and those that they are busy with now.
    pub saved: [f32; 2],
    pub carried: [f32; 2],
    /// The stage until which each side rests.
    pub rest: [u32; 2],
    /// Rows of `Rules::units` that have been sent for.
    pub sent: Vec<usize>,
    /// Rows of units that were recalled, and can be sent for again.
    pub away: Vec<usize>,
    /// Hexes without roads and rails, and the seconds until they are mended.
    pub broken: Vec<(usize, f32)>,
    /// Goes up when `broken` changes, for whoever remembers what a step costs.
    pub breaks: usize,
    /// Ports that cannot be mended to all their levels, and how far they can.
    pub most: Vec<(usize, f32)>,
    /// A side, a row of `Rules::terrain`, and the columns that its attacks over it no longer lose.
    pub ease: Vec<(usize, usize, f32)>,
    /// A row of `Rules::terrain`, and the effort that a step into it costs vehicles now.
    pub ford: Vec<(usize, f32)>,
    /// Orders that events have given: a row of the order of battle, and the towns that it goes for in turn.
    pub aims: Vec<(usize, Vec<usize>)>,
    /// Towns without water.
    pub dry: Vec<usize>,
    /// Where ships take a side's men away: the side, the town, and the points in a stage.
    pub takes: Vec<(usize, usize, f32)>,
    /// Points of men of each side that ships have taken away in all.
    pub away_by_sea: [f32; 2],
}
impl Course {
    pub fn new(scene: &SceneRow, luck: u32) -> Self {
        Self {
            done: vec![false; rules().happenings.len()],
            since: vec![0.0; rules().happenings.len()],
            luck,
            wings: scene.wings,
            trucks_new: scene.trucks_new,
            inflow: [1.0; 2],
            helis: scene.helis,
            saved: [0.0; 2],
            carried: [0.0; 2],
            rest: [0; 2],
            sent: vec![],
            away: vec![],
            broken: vec![],
            breaks: 0,
            most: vec![],
            ease: vec![],
            ford: vec![],
            aims: vec![],
            dry: vec![],
            takes: vec![],
            away_by_sea: [0.0; 2],
        }
    }
    /// How far a port can be mended, of the `levels` that it has.
    pub fn most(&self, town: usize, levels: f32) -> f32 {
        let set = self.most.iter().find(|m| m.0 == town);
        set.map_or(levels, |m| m.1.min(levels))
    }
    /// What a step into this ground costs vehicles off the roads, where an event has set it.
    pub fn ford(&self, terrain: usize) -> Option<f32> {
        self.ford.iter().find(|f| f.0 == terrain).map(|f| f.1)
    }
    /// What the ground takes off a side's attack, in columns.
    pub fn shift(&self, side: usize, terrain: usize) -> f32 {
        let full = rules().terrain[terrain].shift;
        let help = self.ease.iter().find(|e| (e.0, e.1) == (side, terrain));
        help.map_or(full, |e| (full - e.2).max(full.min(0.0)))
    }
}

impl Game {
    /// Looks whether something is to happen. `secs` have gone by since the last look.
    pub(crate) fn happen(&mut self, secs: f32) {
        let before = self.course.broken.len();
        for b in &mut self.course.broken {
            b.1 -= secs;
        }
        self.course.broken.retain(|b| b.1 > 0.0);
        let mut changed = self.course.broken.len() != before;
        for (i, e) in rules().happenings.iter().enumerate() {
            if e.scenario != self.scenario || self.course.done[i] {
                continue;
            }
            if !e
                .when
                .iter()
                .all(|any| any.iter().any(|t| self.holds_true(t)))
            {
                continue;
            }
            self.course.done[i] = true;
            self.course.since[i] = self.stage() as f32 + self.stage_part();
            for act in &e.acts {
                changed |= self.act(act);
            }
            if !e.tell.is_empty() {
                let hex = if e.at.is_empty() {
                    0
                } else {
                    self.map.place(&e.at)
                };
                self.tell(What::Happened, 2, hex, i as f32, 0.0);
            }
        }
        if changed {
            self.course.breaks += 1;
            self.price_steps();
        }
    }
    /// Whether an event has happened.
    pub fn happened(&self, event: usize) -> bool {
        self.course.done[event]
    }
    pub(crate) fn holds_true(&self, term: &Term) -> bool {
        match term {
            Term::Stage(at) => self.stage() as f32 + self.stage_part() >= *at,
            Term::Holds(side, towns) => towns.iter().all(|&t| self.owner[t] == *side),
            Term::Lost(side, towns) => towns.iter().any(|&t| self.owner[t] != *side),
            Term::Near(side, town, far) => {
                let at = self.map.towns[*town].hex;
                let near = |hex: usize| self.map.grid.distance(hex, at) <= *far;
                let mut all = self.units.iter().filter(|u| !u.gone && u.side == *side);
                all.any(|u| near(u.hex))
            }
            Term::Gone(row) => {
                let mut there = self.units.iter().filter(|u| u.row == *row).peekable();
                there.peek().is_some() && there.all(|u| u.gone)
            }
            Term::Beaten(side, share) => {
                let left = self.units.iter().filter(|u| !u.gone && u.side == *side);
                let left: f32 = left.map(|u| u.force.iter().sum::<f32>()).sum();
                // Before a war starts nobody is there, and nobody is beaten.
                let came = self.arrived[*side];
                came > 0.0 && left <= came * (1.0 - share)
            }
            Term::After(event, ago) => {
                let now = self.stage() as f32 + self.stage_part();
                self.course.done[*event] && now - self.course.since[*event] >= *ago
            }
            Term::Chance(name, share) => Rng::new(self.course.luck ^ name).unit() < *share,
            Term::Without(event) => !self.course.done[*event],
            Term::Wings(side, job, least) => self.wings(*side, *job) >= *least,
            Term::Away(side, least) => self.course.away_by_sea[*side] >= *least,
            Term::Loyal(side, least) => self.hearts.on() && self.hearts.mood(*side) >= *least,
            Term::Patience(least) => self.hearts.on() && self.hearts.patience >= *least,
            Term::Not(other) => !self.holds_true(other),
            Term::Wheat(least) => self.harvest() >= *least,
            Term::Down(many, rows) => {
                let down = |row: &&usize| {
                    let mut there = self.units.iter().filter(|u| u.row == **row).peekable();
                    let weak = |u: &Unit| u.points() < u.full_points() * 0.5;
                    let out = |u: &Unit| u.gone || u.ringed || u.state == State::Broken || weak(u);
                    there.peek().is_some() && there.all(out)
                };
                rows.iter().filter(down).count() >= *many
            }
        }
    }
    /// Says whether it changed the roads.
    fn act(&mut self, act: &Act) -> bool {
        let stage = self.stage();
        let c = &mut self.course;
        match act {
            Act::Wings(side, n) => c.wings[*side] = *n,
            Act::Trucks(side, n) => self.trucks[*side] += n,
            Act::TrucksNew(side, n) => c.trucks_new[*side] = *n,
            Act::Inflow(side, share) => c.inflow[*side] = *share,
            Act::Helis(side, n) => {
                let had = c.helis[*side];
                c.helis[*side] = (had + n).max(0.0);
                let more = c.helis[*side] - had;
                self.without_helis(*side, more);
            }
            Act::Harm(side, at, share) => {
                let hex = self.map.place(at);
                let near = |u: &&mut Unit| {
                    !u.gone && u.side == *side && self.map.grid.distance(u.hex, hex) <= 1
                };
                for u in self.units.iter_mut().filter(near) {
                    u.force[MEN] *= 1.0 - share;
                }
            }
            Act::Hit(row, share) => {
                if let Some(i) = self.squadrons.iter().position(|s| s.row == *row && !s.gone) {
                    self.hull_hit(i, rules().squadrons[*row].hull * share);
                }
            }
            Act::Port(town, now, most) => {
                c.most.retain(|m| m.0 != *town);
                c.most.push((*town, *most));
                self.level[*town] = now.min(self.map.towns[*town].levels);
            }
            Act::Ease(side, ground, steps) => {
                c.ease.retain(|e| (e.0, e.1) != (*side, *ground));
                c.ease.push((*side, *ground, *steps));
            }
            Act::Ford(ground, cost) => {
                c.ford.retain(|f| f.0 != *ground);
                c.ford.push((*ground, *cost));
                return true;
            }
            Act::Take(side, town, points) => {
                c.takes.retain(|t| (t.0, t.1) != (*side, *town));
                if *points > 0.0 {
                    c.takes.push((*side, *town, *points));
                }
            }
            Act::Aim(row, towns) => {
                c.aims.retain(|a| a.0 != *row);
                c.aims.push((*row, towns.clone()));
            }
            Act::Sway(by) => self.hearts.sway(*by),
            Act::Patience(by) => {
                self.hearts.patience = (self.hearts.patience + by).clamp(0.0, 1.0);
            }
            Act::Flak(side, points) => self.skies.flak[*side] += points,
            Act::Dry(towns) => c.dry.extend(towns),
            Act::Ruin(share, towns) => {
                for &t in towns {
                    self.quarters[t].rubble = self.quarters[t].rubble.max(*share);
                }
            }
            Act::Rest(side, stages) => c.rest[*side] = stage + stages,
            Act::Send(units) => {
                c.sent.extend(units);
                let (back, away) = c.away.iter().partition(|r| units.contains(r));
                c.away = away;
                let back: Vec<usize> = back;
                for row in back {
                    self.send_again(row);
                }
            }
            Act::Recall(rows) => {
                for u in 0..self.units.len() {
                    let unit = &self.units[u];
                    if unit.gone || !rows.contains(&unit.row) {
                        continue;
                    }
                    let (hex, side) = (unit.hex, unit.side);
                    // What it has with it stays in the nearest dump.
                    if let Some(d) = unit.dump {
                        let left = std::mem::take(&mut self.units[u].stock);
                        for (have, more) in self.dumps[d].goods.iter_mut().zip(left) {
                            *have += more;
                        }
                    }
                    self.units[u].gone = true;
                    self.units[u].halt();
                    self.course.away.push(self.units[u].row);
                    self.tell(What::Left, side, hex, u as f32, 0.0);
                }
            }
            Act::Break(at, stages) => {
                let hex = self.map.place(at);
                self.course.broken.retain(|b| b.0 != hex);
                let secs = stages * rules().time.stage_secs;
                self.course.broken.push((hex, secs));
                return true;
            }
            Act::Mend(at) => {
                let hex = self.map.place(at);
                self.course.broken.retain(|b| b.0 != hex);
                return true;
            }
        }
        false
    }
    /// Points of men of each side that ships have taken away.
    pub fn away(&self) -> [f32; 2] {
        self.course.away_by_sea
    }
    /// Ships take men off, from a town and the hexes next to it, those of the smallest unit first. They leave guns and tanks
    /// behind. Nobody embarks while the enemy stands beside the town, and few under his aircraft and past his warships.
    pub(crate) fn take_away(&mut self, secs: f32) {
        for i in 0..self.course.takes.len() {
            let (side, town, points) = self.course.takes[i];
            let hex = self.map.towns[town].hex;
            if self.owner[town] != side || self.enemy_near(hex, side) {
                continue;
            }
            let raids =
                self.wings_at(1 - side, Mission::Sea, hex) - self.wings_at(side, Mission::Sea, hex);
            let open = 1.0 - (raids * rules().air.ships).clamp(0.0, 0.8);
            let water = self.map.water(&rules().towns[town].0);
            let mut room = points * open * self.water(side, water) * secs / rules().time.stage_secs;
            let near = |u: &Unit| {
                let there = self.map.grid.distance(u.hex, hex) <= 1;
                !u.gone && !u.fake && u.side == side && there
            };
            let mut there: Vec<usize> = (0..self.units.len())
                .filter(|&u| near(&self.units[u]) && !self.enemy_near(self.units[u].hex, side))
                .collect();
            there.sort_by(|&a, &b| {
                let men = |u: usize| self.units[u].force[MEN];
                men(a).total_cmp(&men(b)).then(a.cmp(&b))
            });
            for u in there {
                let went = self.units[u].force[MEN].min(room);
                room -= went;
                self.units[u].force[MEN] -= went;
                self.course.away_by_sea[side] += went;
                if self.units[u].force[MEN] < 0.05 {
                    let at = self.units[u].hex;
                    self.units[u].gone = true;
                    self.units[u].halt();
                    self.tell(What::Left, side, at, u as f32, 0.0);
                }
            }
        }
    }
    /// A unit that was recalled comes again, as strong as it went, and draws what it needs from the dump there.
    fn send_again(&mut self, row: usize) {
        let Some(u) = self.units.iter().position(|u| u.row == row && u.group == 0) else {
            return;
        };
        let side = self.units[u].side;
        let hex = self.map.place(&rules().units[row].at);
        let hex = if self.enemy_on(hex, side) {
            self.safe_end(side)
        } else {
            hex
        };
        let unit = &mut self.units[u];
        (unit.gone, unit.hex, unit.from) = (false, hex, hex);
        (unit.effort, unit.cohesion, unit.still) = (0.0, 0.0, 0.0);
        self.tell(What::Arrived, side, hex, u as f32, 0.0);
    }
    /// Whether an event has left a hex without its roads, bridges and rails.
    pub fn broken(&self, hex: usize) -> bool {
        self.course.broken.iter().any(|b| b.0 == hex)
    }
}
