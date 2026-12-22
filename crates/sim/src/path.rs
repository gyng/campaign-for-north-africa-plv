//! Ways across the map. The caller gives the cost of each step, so foot, wheels and rain all use this.
//! It is asked for the hex, its neighbour, and which of its six sides that is on.
use crate::hex::Grid;
use std::cmp::Ordering;
use std::collections::BinaryHeap;

struct Open(f32, usize);
impl PartialEq for Open {
    fn eq(&self, o: &Self) -> bool {
        self.cmp(o) == Ordering::Equal
    }
}
impl Eq for Open {}
impl PartialOrd for Open {
    fn partial_cmp(&self, o: &Self) -> Option<Ordering> {
        Some(self.cmp(o))
    }
}
impl Ord for Open {
    /// The cheapest first. The hex breaks a tie, so every machine agrees.
    fn cmp(&self, o: &Self) -> Ordering {
        o.0.total_cmp(&self.0).then(o.1.cmp(&self.1))
    }
}

/// The cheapest way from `a` to `b`, both ends included. `least` is the lowest cost any step can have.
pub fn find(
    grid: &Grid,
    a: usize,
    b: usize,
    least: f32,
    cost: impl Fn(usize, usize, usize) -> Option<f32>,
) -> Option<Vec<usize>> {
    let mut far = vec![f32::MAX; grid.len()];
    let mut from = vec![u32::MAX; grid.len()];
    let mut open = BinaryHeap::new();
    far[a] = 0.0;
    open.push(Open(0.0, a));
    while let Some(Open(guess, h)) = open.pop() {
        if h == b {
            let mut way = vec![b];
            let mut at = b;
            while at != a {
                at = from[at] as usize;
                way.push(at);
            }
            way.reverse();
            return Some(way);
        }
        if guess > far[h] + grid.distance(h, b) as f32 * least + 1e-3 {
            continue;
        }
        for (side, n) in grid.around(h).into_iter().enumerate() {
            let Some(n) = n else { continue };
            let Some(c) = cost(h, n, side) else { continue };
            let d = far[h] + c;
            if d < far[n] {
                far[n] = d;
                from[n] = h as u32;
                open.push(Open(d + grid.distance(n, b) as f32 * least, n));
            }
        }
    }
    None
}

/// Cost from `a` to everywhere within `most`. `f32::MAX` is out of reach.
pub fn field(
    grid: &Grid,
    a: usize,
    most: f32,
    cost: impl Fn(usize, usize, usize) -> Option<f32>,
) -> Vec<f32> {
    let mut far = vec![f32::MAX; grid.len()];
    let mut open = BinaryHeap::new();
    far[a] = 0.0;
    open.push(Open(0.0, a));
    while let Some(Open(d, h)) = open.pop() {
        if d > far[h] {
            continue;
        }
        for (side, n) in grid.around(h).into_iter().enumerate() {
            let Some(n) = n else { continue };
            let Some(c) = cost(h, n, side) else { continue };
            let d = d + c;
            if d <= most && d < far[n] {
                far[n] = d;
                open.push(Open(d, n));
            }
        }
    }
    far
}
