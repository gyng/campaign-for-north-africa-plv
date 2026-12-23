//! Keeps what each dump's search over the map found, and mends it where hexes opened or closed since. A war of many
//! months works out its supply lines tens of thousands of times, and hardly anything changes from one to the next.
//! The numbers are the same to the last bit as those of a new search: every hex has the lowest sum of steps from the
//! dump, whichever way it is found.
use std::cmp::Reverse;
use std::collections::BinaryHeap;

/// Hexes still to look at, the nearest first. Effort is never below zero, so its bits sort as the number does, and
/// one whole number holds both the effort and the hex. That is about twice as fast as comparing the two.
#[derive(Default, Clone)]
struct Open(BinaryHeap<Reverse<u64>>);
impl Open {
    fn push(&mut self, far: f32, hex: usize) {
        self.0
            .push(Reverse(u64::from(far.to_bits()) << 32 | hex as u64));
    }
    fn pop(&mut self) -> Option<(f32, usize)> {
        let Reverse(both) = self.0.pop()?;
        Some((f32::from_bits((both >> 32) as u32), both as u32 as usize))
    }
}

/// The ground as one side's trucks see it.
pub struct Roads<'a> {
    /// The six neighbours of each hex, `u32::MAX` where there is none. See `Grid::neighbours`.
    pub near: &'a [u32],
    /// Effort for each step, six to a hex, or `f32::MAX`.
    pub steps: &'a [f32],
    /// Hexes too close to the enemy.
    pub shut: &'a [bool],
}
impl Roads<'_> {
    /// Effort from `a` into its neighbour `b`, which lies on that side of it.
    pub fn cost(&self, a: usize, b: usize, side: usize) -> Option<f32> {
        let c = self.steps[a * 6 + side];
        (!self.shut[b] && c < f32::MAX).then_some(c)
    }
    /// The neighbours of a hex, with the side that each is on.
    fn around(&self, h: usize) -> impl Iterator<Item = (usize, usize)> + '_ {
        let all = self.near[h * 6..h * 6 + 6].iter().enumerate();
        all.filter(|(_, &n)| n != u32::MAX)
            .map(|(side, &n)| (side, n as usize))
    }
    /// Effort into `b` from its neighbour on that side.
    fn into(&self, b: usize, a: usize, side: usize) -> Option<f32> {
        self.cost(a, b, (side + 3) % 6)
    }
}

/// What one side's supply lines were last worked out from, and what came of it.
#[derive(Default, Clone)]
pub struct Lines {
    /// Goes up each time they are worked out.
    count: u32,
    sky: usize,
    pub shut: Vec<bool>,
    /// By dump.
    of: Vec<Kept>,
}
#[derive(Default, Clone)]
struct Kept {
    /// The `count` that this is from. Older than the last one and it is no use.
    count: u32,
    far: Vec<f32>,
    /// The search for its way: from where, and the hexes it asked about.
    way: Option<(usize, Vec<bool>)>,
}
impl Lines {
    /// Takes in which hexes are shut now, and gives back those that were not as they are. `None` is to start afresh.
    pub fn turn(&mut self, sky: usize, shut: Vec<bool>, dumps: usize) -> Option<Vec<usize>> {
        let same = self.count > 0 && self.sky == sky;
        let changed = same.then(|| {
            let both = shut.iter().zip(&self.shut).enumerate();
            both.filter(|(_, (a, b))| a != b).map(|(h, _)| h).collect()
        });
        self.of.resize(dumps, Kept::default());
        (self.count, self.sky, self.shut) = (self.count + 1, sky, shut);
        changed
    }
    /// Brings one dump up to date. Says whether its field is another one now.
    pub fn field(
        &mut self,
        d: usize,
        roads: &Roads,
        start: usize,
        most: f32,
        changed: Option<&[usize]>,
    ) -> bool {
        let kept = &mut self.of[d];
        let fresh = kept.count + 1 != self.count;
        kept.count = self.count;
        match changed.filter(|_| !fresh) {
            Some(changed) => {
                let asked = |w: &(usize, Vec<bool>)| !changed.iter().any(|&h| w.1[h]);
                kept.way = kept.way.take().filter(asked);
                mend(roads, start, most, &mut kept.far, changed)
            }
            None => {
                kept.way = None;
                kept.far = search(roads, start, most);
                true
            }
        }
    }
    /// A dump that changed hands has to be looked at anew, by both sides.
    pub fn forget(&mut self, d: usize) {
        if let Some(kept) = self.of.get_mut(d) {
            *kept = Kept::default();
        }
    }
    /// For a dump that nobody fills. What was known of its way is gone with the way.
    pub fn lose_way(&mut self, d: usize) {
        self.of[d].way = None;
    }
    pub fn far(&self, d: usize) -> &[f32] {
        &self.of[d].far
    }
    /// Whether the last search for this way would go just as it did.
    pub fn known(&self, d: usize, from: usize) -> bool {
        self.of[d].way.as_ref().is_some_and(|w| w.0 == from)
    }
    pub fn keep(&mut self, d: usize, from: usize, asked: Vec<bool>) {
        self.of[d].way = Some((from, asked));
    }
}

/// The lowest effort from `start` to each hex within `most`. `f32::MAX` is out of reach.
fn search(roads: &Roads, start: usize, most: f32) -> Vec<f32> {
    let mut far = vec![f32::MAX; roads.shut.len()];
    far[start] = 0.0;
    let mut open = Open::default();
    open.push(0.0, start);
    spread(roads, most, &mut far, &mut open);
    far
}
/// Goes on from the hexes in `open` for as long as that is shorter. Says whether there was anything to do.
fn spread(roads: &Roads, most: f32, far: &mut [f32], open: &mut Open) -> bool {
    let mut any = false;
    while let Some((d, h)) = open.pop() {
        if d > far[h] {
            continue;
        }
        any = true;
        // Written out, because a war spends half its time here.
        let (near, steps) = (
            &roads.near[h * 6..h * 6 + 6],
            &roads.steps[h * 6..h * 6 + 6],
        );
        for (&n, &c) in near.iter().zip(steps) {
            // A step that nobody can take costs more than `most`.
            let d = d + c;
            if d > most || n == u32::MAX {
                continue;
            }
            let n = n as usize;
            if d < far[n] && !roads.shut[n] {
                far[n] = d;
                open.push(d, n);
            }
        }
    }
    any
}

/// Mends `far` after the hexes in `changed` opened or closed. Says whether anything is different now.
fn mend(roads: &Roads, start: usize, most: f32, far: &mut [f32], changed: &[usize]) -> bool {
    let mut open = Open::default();
    let mut lost: Vec<usize> = vec![];
    // First whatever was reached through a hex that is closed now, the nearest first.
    for &h in changed {
        if roads.shut[h] && h != start && far[h] < f32::MAX {
            open.push(far[h], h);
        }
    }
    while let Some((d, h)) = open.pop() {
        if far[h] != d {
            continue;
        }
        // Another way that is as short is enough. It comes from nearer the start, so that hex has been seen to already.
        let mut near = roads.around(h);
        if near
            .any(|(side, n)| far[n] < d && roads.into(h, n, side).is_some_and(|c| far[n] + c == d))
        {
            continue;
        }
        far[h] = f32::MAX;
        lost.push(h);
        for (side, n) in roads.around(h) {
            // Only what was reached from here.
            let from_here = far[n] < f32::MAX && far[n] == d + roads.steps[h * 6 + side];
            if n != start && from_here {
                open.push(far[n], n);
            }
        }
    }
    // Then on from the edge of what is left, into what was lost and what has opened.
    let opened = changed.iter().filter(|&&h| !roads.shut[h] && h != start);
    for &h in lost.iter().chain(opened) {
        for (side, n) in roads.around(h) {
            if far[n] == f32::MAX {
                continue;
            }
            let Some(c) = roads.into(h, n, side) else {
                continue;
            };
            let d = far[n] + c;
            if d <= most && d < far[h] {
                far[h] = d;
                open.push(d, h);
            }
        }
    }
    spread(roads, most, far, &mut open) || !lost.is_empty()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::hex::Grid;
    use crate::path;
    use crate::rng::Rng;

    #[test]
    fn a_mended_search_is_the_same_as_a_new_one() {
        let mut rng = Rng::new(7);
        let grid = Grid { cols: 40, rows: 30 };
        let n = grid.len();
        let near = grid.neighbours();
        // Steps as on a real map: roads, tracks, slow ground and no way at all.
        let steps: Vec<f32> = (0..n * 6)
            .map(|_| [0.5, 0.5, 1.0, 2.0, 2.0, 4.0, f32::MAX][rng.below(7)])
            .collect();
        let mut shut = vec![false; n];
        let start = 615;
        let fresh = |shut: &[bool]| {
            let roads = Roads {
                near: &near,
                steps: &steps,
                shut,
            };
            path::field(&grid, start, 30.0, |a, b, side| roads.cost(a, b, side))
        };
        let mut far = fresh(&shut);
        for _ in 0..600 {
            let changed: Vec<usize> = (0..1 + rng.below(12)).map(|_| rng.below(n)).collect();
            let mut changed: Vec<usize> = changed.into_iter().collect();
            changed.sort_unstable();
            changed.dedup();
            for &h in &changed {
                shut[h] = !shut[h];
            }
            let roads = Roads {
                near: &near,
                steps: &steps,
                shut: &shut,
            };
            let before = far.clone();
            let moved = mend(&roads, start, 30.0, &mut far, &changed);
            let bits = |v: &[f32]| v.iter().map(|f| f.to_bits()).collect::<Vec<_>>();
            assert_eq!(bits(&far), bits(&fresh(&shut)));
            assert!(moved || bits(&before) == bits(&far));
        }
    }
}
