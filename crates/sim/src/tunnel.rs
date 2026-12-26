//! Tunnels that a side has dug between towns. Its men on foot go through them unseen, without breaking off a fight, for as long
//! as it holds every town on the way. A theatre that leaves `pace` at 0 has none.
use crate::data::*;
use crate::game::Game;
use crate::unit::*;
use std::collections::VecDeque;

/// Pairs of towns with a tunnel between them, as rows of `Rules::towns`.
pub fn pairs(r: &Rules) -> Vec<[usize; 2]> {
    let row = |key: &str| r.towns.iter().position(|(k, _)| k == key);
    let mut all = vec![];
    for line in &r.tunnels.lines {
        let towns: Vec<usize> = line.split(' ').filter_map(row).collect();
        all.extend(towns.windows(2).map(|p| [p[0], p[1]]));
    }
    all
}

impl Unit {
    /// Whether it is on its way through a tunnel now. No enemy sees it there.
    pub fn under(&self) -> bool {
        rules().tunnels.pace[self.side] > 0.0 && !self.train.is_empty()
    }
}

impl Game {
    /// The towns that a unit passes on its way through the tunnels, the next one last, if they lead there.
    pub fn by_tunnel(&self, u: usize, to: usize) -> Option<Vec<usize>> {
        let unit = &self.units[u];
        if rules().tunnels.pace[unit.side] <= 0.0 || unit.arm != Arm::Foot {
            return None;
        }
        let own = |t: &usize| self.owner[*t] == unit.side;
        let from = self.map.town(unit.hex).filter(own)?;
        let goal = self.map.town(to).filter(|t| own(t) && *t != from)?;
        let pairs = pairs(rules());
        let mut back = vec![usize::MAX; self.map.towns.len()];
        back[from] = from;
        let mut open = VecDeque::from([from]);
        while let Some(at) = open.pop_front() {
            for next in pairs.iter().filter_map(|&[a, b]| match at {
                _ if at == a => Some(b),
                _ if at == b => Some(a),
                _ => None,
            }) {
                if back[next] == usize::MAX && own(&next) {
                    back[next] = at;
                    open.push_back(next);
                }
            }
        }
        if back[goal] == usize::MAX {
            return None;
        }
        let mut way = vec![goal];
        while let Some(&t) = way.last().filter(|&&t| back[t] != from) {
            way.push(back[t]);
        }
        Some(way.into_iter().map(|t| self.map.towns[t].hex).collect())
    }
    /// The same from where it stands, for the page, and how many stages it takes.
    pub fn below(&self, u: usize, to: usize) -> Option<(Vec<usize>, f32)> {
        let mut way = self.by_tunnel(u, to)?;
        way.push(self.units[u].hex);
        way.reverse();
        let hexes: i32 = way
            .windows(2)
            .map(|p| self.map.grid.distance(p[0], p[1]))
            .sum();
        Some((way, hexes as f32 / rules().tunnels.pace[self.units[u].side]))
    }
    /// Sends a unit underground, if a tunnel leads where it is to go.
    pub(crate) fn burrow(&mut self, u: usize, to: usize) -> bool {
        let Some(way) = self.by_tunnel(u, to) else {
            return false;
        };
        let unit = &mut self.units[u];
        unit.stand();
        unit.order = None;
        unit.train = way;
        unit.goal = Some(to);
        true
    }
    /// One tick of a unit in a tunnel. It costs no effort. It counts as in the next town from the moment it sets out for it.
    pub(crate) fn creep(&mut self, u: usize) {
        let side = self.units[u].side;
        let Some(&next) = self.units[u].train.last() else {
            return;
        };
        if self.units[u].step == 0.0 {
            let unit = &self.units[u];
            let held = self.map.town(next).is_some_and(|t| self.owner[t] == side);
            let last = unit.train.len() == 1;
            // A new order, a town that was lost, or no room there: then it comes up where it is.
            if unit.order.is_some()
                || !held
                || self.enemy_on(next, side)
                || last && !self.room(next, side, unit.size, u)
            {
                self.units[u].stand();
                return;
            }
            let unit = &mut self.units[u];
            (unit.from, unit.hex) = (unit.hex, next);
        }
        let r = rules();
        let far = self.map.grid.distance(self.units[u].from, next).max(1);
        let unit = &mut self.units[u];
        unit.state = State::Moving;
        unit.still = 0.0;
        unit.step += r.tunnels.pace[side] * DT / r.time.stage_secs / far as f32;
        if unit.step < 1.0 {
            return;
        }
        unit.step = 0.0;
        unit.from = unit.hex;
        unit.train.pop();
        if unit.train.is_empty() {
            unit.stand();
        }
    }
}
