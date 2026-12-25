//! Events: what a campaign's data has happen when something else has. Each has conditions that must all hold, and then does
//! its work once. See `[event]` in `rules.toml` for the words. The computer and the player get the same ones. new
use crate::data::*;
use crate::events::What;
use crate::game::Game;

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
    /// Another event has happened. It is a row of `Rules::happenings`.
    After(usize),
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
    /// No road, bridge or railway at a place, for so many stages.
    Break(String, f32),
    Mend(String),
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
    pub town: &'a dyn Fn(&str) -> Option<usize>,
    pub unit: &'a dyn Fn(&str) -> Option<usize>,
    pub event: &'a dyn Fn(&str) -> Option<usize>,
}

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
    fn read(text: &str, names: &Names) -> Option<Term> {
        let words: Vec<&str> = text.split_whitespace().collect();
        let (&what, rest) = words.split_first()?;
        let many = rest.get(1..).unwrap_or_default();
        let (term, takes) = match what {
            "stage" => (Term::Stage(number(rest.first())?), 1),
            "holds" => (
                Term::Holds(side(rest.first())?, all(many, names.town)?),
                rest.len(),
            ),
            "lost" => (
                Term::Lost(side(rest.first())?, all(many, names.town)?),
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
            "after" => (Term::After((names.event)(rest.first()?)?), 1),
            _ => return None,
        };
        (rest.len() == takes).then_some(term)
    }
}
impl Act {
    fn read(text: &str, names: &Names) -> Option<Act> {
        let words: Vec<&str> = text.split_whitespace().collect();
        let (&what, rest) = words.split_first()?;
        let place =
            |w: &&str| (w.starts_with('@') || (names.town)(w).is_some()).then(|| w.to_string());
        let (of, much) = (side(rest.first()), rest.get(1));
        let (act, takes) = match what {
            "wings" => (Act::Wings(of?, number(much)?), 2),
            "trucks" => (Act::Trucks(of?, number(much)?), 2),
            "trucks_new" => (Act::TrucksNew(of?, number(much)?), 2),
            "inflow" => (Act::Inflow(of?, number(much)?), 2),
            "rest" => (Act::Rest(of?, number(much)?), 2),
            "send" => (Act::Send(all(rest, names.unit)?), rest.len()),
            "break" => (Act::Break(place(rest.first()?)?, number(much)?), 2),
            "mend" => (Act::Mend(place(rest.first()?)?), 1),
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
        let when = t.get::<Vec<String>>("when")?.into_iter().map(|line| {
            let one = |part: &str| Term::read(part, names).ok_or(bad(part, "a condition"));
            line.split(" or ").map(one).collect()
        });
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
    pub wings: [usize; 2],
    pub trucks_new: [f32; 2],
    pub inflow: [f32; 2],
    /// The stage until which each side rests.
    pub rest: [u32; 2],
    /// Rows of `Rules::units` that have been sent for.
    pub sent: Vec<usize>,
    /// Hexes without roads and rails, and the seconds until they are mended.
    pub broken: Vec<(usize, f32)>,
    /// Goes up when `broken` changes, for whoever remembers what a step costs.
    pub breaks: usize,
}
impl Course {
    pub fn new(scene: &SceneRow) -> Self {
        Self {
            done: vec![false; rules().happenings.len()],
            wings: scene.wings,
            trucks_new: scene.trucks_new,
            inflow: [1.0; 2],
            rest: [0; 2],
            sent: vec![],
            broken: vec![],
            breaks: 0,
        }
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
    fn holds_true(&self, term: &Term) -> bool {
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
                left <= self.arrived[*side] * (1.0 - share)
            }
            Term::After(event) => self.course.done[*event],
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
            Act::Rest(side, stages) => c.rest[*side] = stage + stages,
            Act::Send(units) => c.sent.extend(units),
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
    /// Whether an event has left a hex without its roads, bridges and rails.
    pub fn broken(&self, hex: usize) -> bool {
        self.course.broken.iter().any(|b| b.0 == hex)
    }
}
