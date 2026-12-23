//! What a side has to do to win: how the war would end now, which towns would make that better, and which of its own
//! the enemy needs. It comes from the scenario's `results`, so a new campaign needs nothing else.
use crate::data::*;
use crate::game::Game;

/// Most towns of a scenario's results that count, and most that one plan takes.
const TOWNS: usize = 14;
const MOST: usize = 3;
/// What winning counts for, over losing, besides the steps between.
const WIN: f32 = 3.0;
/// A new plan has to be this much better than the one in hand.
const STICK: f32 = 1.3;

/// A line of `results`: how many of which towns, all of them together.
type Line = Vec<(usize, Vec<usize>)>;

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

fn lines(s: &SceneRow) -> Vec<Line> {
    let row = |t: &str| rules().towns.iter().position(|(k, _)| k == t);
    let part = |need: &String| match need.split_once(" of ") {
        Some((many, list)) => (
            many.parse().unwrap_or(1),
            list.split(' ').filter_map(row).collect(),
        ),
        None => (1, row(need).into_iter().collect()),
    };
    s.results
        .iter()
        .map(|line| line.iter().map(part).collect())
        .collect()
}
/// How it ends for `side` when side 0 has these towns. The same as `Game::standing`.
fn end(lines: &[Line], side: usize, first: impl Fn(usize) -> bool) -> i32 {
    let met =
        |(many, list): &(usize, Vec<usize>)| list.iter().filter(|&&t| first(t)).count() >= *many;
    let line = lines.iter().position(|line| line.iter().all(met));
    let end = line.and_then(|i| [3, 2, 1, -1, -2].get(i).copied());
    end.unwrap_or(-3) * if side == 0 { 1 } else { -1 }
}
fn worth(end: i32) -> f32 {
    end as f32 + if end > 0 { WIN } else { 0.0 }
}

impl Game {
    /// The best few towns for `side` to take, for what they cost, and how it ends then.
    fn path(
        &self,
        side: usize,
        lines: &[Line],
        cost: &dyn Fn(usize) -> f32,
        had: &[usize],
    ) -> (i32, Vec<usize>) {
        let now = end(lines, side, |t| self.owner[t] == 0);
        let mut towns: Vec<usize> = lines
            .iter()
            .flatten()
            .flat_map(|(_, l)| l.clone())
            .collect();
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
            let then = end(lines, side, |t| (self.owner[t] == 0) != take.contains(&t));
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
        let lines = lines(self.scene());
        let (then, take) = self.path(side, &lines, cost[0], had);
        let (_, keep) = self.path(1 - side, &lines, cost[1], &[]);
        Purpose {
            now: end(&lines, side, |t| self.owner[t] == 0),
            then,
            take,
            keep,
            late: self.stage() as f32 / self.scene().stages.max(1) as f32,
        }
    }
}
