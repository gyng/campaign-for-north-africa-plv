//! The quartermaster. It shares out trucks, opens dumps behind an advance and closes ones nobody uses.
//! Both sides have one. The player sets priorities over it, and can turn the dump part off.
use crate::data::*;
use crate::game::Game;
use crate::supply::{Base, Column, Leg};
use crate::unit::State;

impl Game {
    pub(crate) fn staff(&mut self, side: usize) {
        if self.auto_dumps[side] {
            self.open_dumps(side);
        }
        self.link(side);
        self.add_up(side);
        self.share_trucks(side);
        self.send(side);
        self.plan_ships();
        self.plan_air(side);
    }

    /// What each dump must pass on as well as what it hands out.
    fn add_up(&mut self, side: usize) {
        for d in self.dumps.iter_mut().filter(|d| d.side == side) {
            d.through = d.need;
        }
        for d in 0..self.dumps.len() {
            if self.dumps[d].gone || self.dumps[d].side != side {
                continue;
            }
            let need = self.dumps[d].need;
            let mut at = self.dumps[d].source;
            for _ in 0..self.dumps.len() {
                let Some(up) = at else { break };
                for (sum, more) in self.dumps[up].through.iter_mut().zip(need) {
                    *sum += more;
                }
                at = self.dumps[up].source;
            }
        }
    }

    fn share_trucks(&mut self, side: usize) {
        let s = &rules().supply;
        let total = (self.trucks[side] / s.column) as usize;
        let mut asks = vec![];
        for d in 0..self.dumps.len() {
            self.dumps[d].want = if self.dumps[d].side == side {
                0
            } else {
                self.dumps[d].want
            };
            let dump = &self.dumps[d];
            if dump.gone || dump.side != side || dump.source.is_none() || dump.priority == 0 {
                continue;
            }
            let tons: f32 = dump.through.iter().sum::<f32>().max(60.0);
            let trip = dump.far * 2.0 / s.convoy_effort + 0.2;
            // Enough to keep up, and half again to build a stock.
            let ask = tons * trip * 1.5 / (s.column * s.lift);
            asks.push((d, ask.max(0.3) * if dump.priority == 2 { 3.0 } else { 1.0 }));
        }
        let all: f32 = asks.iter().map(|a| a.1).sum();
        let scale = (total as f32 / all.max(0.1)).min(1.5);
        let mut left = total;
        // The hungriest first, so rounding never starves them.
        asks.sort_by(|a, b| b.1.total_cmp(&a.1).then(a.0.cmp(&b.0)));
        for (d, ask) in asks {
            let give = ((ask * scale).round() as usize).max(1).min(left);
            self.dumps[d].want = give;
            left -= give;
        }
    }

    fn send(&mut self, side: usize) {
        let s = &rules().supply;
        let used: f32 = self
            .columns
            .iter()
            .filter(|c| c.side == side)
            .map(|c| c.trucks)
            .sum();
        let mut idle = self.trucks[side] - used;
        for d in 0..self.dumps.len() {
            let dump = &self.dumps[d];
            if dump.gone || dump.side != side {
                continue;
            }
            let Some(from) = dump.source else { continue };
            let have = self
                .columns
                .iter()
                .filter(|c| c.to == d && c.side == side)
                .count();
            let start = self.dumps[from].hex;
            // One at a time, so they spread out along the road.
            if have < dump.want && idle >= s.column {
                idle -= s.column;
                self.columns.push(Column {
                    id: self.tick * 64 + d as u32 % 64,
                    side,
                    from,
                    to: d,
                    way: vec![start],
                    at: 0,
                    step: 0.0,
                    hex: start,
                    trucks: s.column,
                    cargo: [0.0; 4],
                    leg: Leg::Loading(1.0),
                    stuck: 0.0,
                });
            }
        }
    }

    fn open_dumps(&mut self, side: usize) {
        let s = &rules().supply;
        let field = |g: &Game| {
            let on = |d: &&crate::supply::Dump| !d.gone && d.side == side && d.base == Base::Field;
            g.dumps.iter().filter(on).count()
        };
        // Close the emptiest that nobody uses when they are nearly all taken.
        if field(self) + 1 >= s.dumps {
            let quiet = (0..self.dumps.len())
                .filter(|&d| {
                    let x = &self.dumps[d];
                    let feeds = self.dumps.iter().any(|o| !o.gone && o.source == Some(d));
                    !x.gone
                        && x.side == side
                        && x.base == Base::Field
                        && x.idle > rules().time.stage_secs
                        && !feeds
                })
                .min_by(|&a, &b| {
                    let tons = |d: usize| self.dumps[d].goods.iter().sum::<f32>();
                    tons(a).total_cmp(&tons(b))
                });
            if let Some(d) = quiet {
                self.dumps[d].gone = true;
            }
        }
        for u in 0..self.units.len() {
            let unit = &self.units[u];
            let far = unit
                .dump
                .and_then(|d| self.dumps[d].reach.get(unit.hex).copied())
                .unwrap_or(f32::MAX);
            let settled = unit.state != State::Moving || unit.dump.is_none();
            if unit.gone || unit.side != side || far < s.reach * 0.6 || !settled {
                continue;
            }
            // On a road or a track if there is one close by.
            let hex = unit.hex;
            let way = |h: usize| self.map.road[h] | self.map.track[h] != 0;
            let near = self
                .map
                .grid
                .around(hex)
                .into_iter()
                .flatten()
                .filter(|&h| self.map.is_land(h) && way(h));
            let spot = if way(hex) { Some(hex) } else { near.min() }.unwrap_or(hex);
            if self.found(side, spot).is_ok() {
                return;
            }
        }
    }
}
