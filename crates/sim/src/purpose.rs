//! What a side has to do to win: how the war would end now, which towns would make that better, and which of its own
//! the enemy needs. It comes from the scenario's `results`, so a new campaign needs nothing else.
use crate::data::*;
use crate::event::Term;
use crate::game::Game;

/// Most towns of a scenario's results that count, and most that one plan takes.
const TOWNS: usize = 14;
const MOST: usize = 3;
/// What winning counts for, over losing, besides the steps between.
const WIN: f32 = 3.0;
/// A new plan has to be this much better than the one in hand.
const STICK: f32 = 1.3;

/// A line of `results`: what it asks for, all of it together.
type Line = Vec<Need>;

/// What a side is after. The results run from 3, its best, to -3.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Purpose {
    /// How it would end for this side as things stand, and with those towns taken.
    pub now: i32,
    pub then: i32,
    pub take: Vec<usize>,
    /// What the enemy would have to take to do better.
    pub keep: Vec<usize>,
    /// Share of the war that has gone by.
    pub late: f32,
}

/// The towns that a need is about. Of its conditions only those about towns can be planned for.
fn towns(need: &Need) -> Vec<usize> {
    match need {
        Need::Towns(_, list) => list.clone(),
        Need::Facts(any) => any.iter().flat_map(about).copied().collect(),
    }
}
fn about(term: &Term) -> &[usize] {
    match term {
        Term::Holds(0, list) => list,
        _ => &[],
    }
}
fn worth(end: i32) -> f32 {
    end as f32 + if end > 0 { WIN } else { 0.0 }
}

impl Game {
    /// How it ends for `side` when side 0 has these towns and all else is as it is now. The same as `Game::standing`.
    fn end(&self, lines: &[Line], side: usize, first: impl Fn(usize) -> bool) -> i32 {
        let met = |need: &Need| match need {
            Need::Towns(many, list) => list.iter().filter(|&&t| first(t)).count() >= *many,
            Need::Facts(any) => any.iter().any(|term| match about(term) {
                [] => self.holds_true(term),
                list => list.iter().all(|&t| first(t)),
            }),
        };
        let line = lines.iter().position(|line| line.iter().all(met));
        let end = line.and_then(|i| [3, 2, 1, -1, -2].get(i).copied());
        end.unwrap_or(-3) * if side == 0 { 1 } else { -1 }
    }
    /// The best few towns for `side` to take, for what they cost, and how it ends then.
    fn path(
        &self,
        side: usize,
        lines: &[Line],
        cost: &dyn Fn(usize) -> f32,
        had: &[usize],
    ) -> (i32, Vec<usize>) {
        let now = self.end(lines, side, |t| self.owner[t] == 0);
        let mut towns: Vec<usize> = lines.iter().flatten().flat_map(towns).collect();
        towns.sort_unstable();
        towns.dedup();
        towns.retain(|&t| self.owner[t] != side);
        towns.sort_by(|&a, &b| cost(a).total_cmp(&cost(b)).then(a.cmp(&b)));
        towns.truncate(TOWNS);
        let mut best = (0.0, now, vec![]);
        for set in 1u32..1 << towns.len() {
            if set.count_ones() as usize > MOST {
                continue;
            }
            let take: Vec<usize> = (0..towns.len())
                .filter(|i| set >> i & 1 == 1)
                .map(|i| towns[i])
                .collect();
            let then = self.end(lines, side, |t| (self.owner[t] == 0) != take.contains(&t));
            if then <= now {
                continue;
            }
            let gain = worth(then) - worth(now);
            let mut score = gain / take.iter().map(|&t| cost(t)).sum::<f32>();
            if take == had {
                score *= STICK;
            }
            if score > best.0 {
                best = (score, then, take);
            }
        }
        (best.1, best.2)
    }

    /// `cost` says what each town would take, for this side and for the enemy.
    pub(crate) fn purpose(
        &self,
        side: usize,
        cost: [&dyn Fn(usize) -> f32; 2],
        had: &[usize],
    ) -> Purpose {
        let lines = &rules().scenarios[self.scenario].needs;
        let (then, take) = self.path(side, lines, cost[0], had);
        let (_, keep) = self.path(1 - side, lines, cost[1], &[]);
        Purpose {
            now: self.end(lines, side, |t| self.owner[t] == 0),
            then,
            take,
            keep,
            late: self.stage() as f32 / self.scene().stages.max(1) as f32,
        }
    }
}
