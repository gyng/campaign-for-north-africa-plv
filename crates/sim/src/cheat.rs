//! What the dev menu can do to a war. These are orders like any other, so a save plays them again and both pages of a
//! two-player war do the same. They may touch either side.
use crate::command::Refusal;
use crate::events::What;
use crate::game::Game;
use crate::supply::Base;
use crate::unit::State;
use crate::weather::Sky;

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Cheat {
    /// Makes a unit fresh, full and whole, or all of the side that asks.
    Refit { unit: Option<usize> },
    /// Puts a unit on a hex at once. It takes what is there, as if it had come on foot.
    Drop { unit: usize, hex: usize },
    /// Takes a unit off the map, as lost.
    Kill { unit: usize },
    /// Tons of each good in a dump, or in all of the side that asks.
    Stock { dump: Option<usize>, tons: f32 },
    /// Gives a town to a side.
    Town { town: usize, side: usize },
    /// The weather until the next change.
    Weather { sky: usize },
    /// Lets a side see everything.
    Reveal { side: usize, on: bool },
    /// Hands a side to the computer, or takes it back.
    Computer { side: usize, on: bool },
    /// Ends the war with this result.
    End { result: i32 },
}

impl Cheat {
    /// Orders from `FIRST` on.
    pub const FIRST: i32 = 40;
    pub fn decode(op: i32, a: i32, b: i32) -> Option<Cheat> {
        let one = |v: i32| usize::try_from(v).ok();
        let must = |v: i32| usize::try_from(v).unwrap_or(usize::MAX);
        Some(match op - Self::FIRST {
            0 => Cheat::Refit { unit: one(a) },
            1 => Cheat::Drop {
                unit: must(a),
                hex: must(b),
            },
            2 => Cheat::Kill { unit: must(a) },
            3 => Cheat::Stock {
                dump: one(a),
                tons: b.clamp(0, 1_000_000) as f32,
            },
            4 => Cheat::Town {
                town: must(a),
                side: must(b),
            },
            5 => Cheat::Weather { sky: must(a) },
            6 => Cheat::Reveal {
                side: must(a),
                on: b > 0,
            },
            7 => Cheat::Computer {
                side: must(a),
                on: b > 0,
            },
            8 => Cheat::End {
                result: a.clamp(-3, 3),
            },
            _ => return None,
        })
    }
}

impl Game {
    pub(crate) fn cheat(&mut self, by: usize, c: Cheat) -> Result<(), Refusal> {
        let alive = |g: &Game, unit: usize| {
            let there = g.units.get(unit).is_some_and(|u| !u.gone);
            there.then_some(unit).ok_or(Refusal::NoUnit)
        };
        let a_side = |side: usize| (side < 2).then_some(side).ok_or(Refusal::NotYours);
        match c {
            Cheat::Refit { unit: Some(unit) } => {
                alive(self, unit)?;
                self.refit(unit);
            }
            Cheat::Refit { unit: None } => {
                for u in 0..self.units.len() {
                    if !self.units[u].gone && self.units[u].side == by {
                        self.refit(u);
                    }
                }
            }
            Cheat::Drop { unit, hex } => {
                alive(self, unit)?;
                let side = self.units[unit].side;
                if hex >= self.map.grid.len()
                    || !self.map.is_land(hex)
                    || self.enemy_on(hex, side)
                    || !self.room(hex, side, self.units[unit].size, unit)
                {
                    return Err(Refusal::NoWay);
                }
                let u = &mut self.units[unit];
                u.halt();
                u.then.clear();
                u.train.clear();
                (u.hex, u.from, u.slide, u.step) = (hex, hex, 0.0, 0.0);
                self.enter(unit);
                self.look();
            }
            Cheat::Kill { unit } => {
                alive(self, unit)?;
                self.lose(unit, What::Destroyed);
                self.look();
            }
            Cheat::Stock { dump, tons } => {
                if dump.is_some_and(|d| self.dumps.get(d).is_none_or(|d| d.gone)) {
                    return Err(Refusal::NoUnit);
                }
                for (i, d) in self.dumps.iter_mut().enumerate() {
                    let mine = dump.map_or(d.side == by, |x| x == i);
                    // The edge of the map never runs out.
                    if mine && !d.gone && d.base != Base::Edge {
                        d.goods = [tons; 4];
                    }
                }
            }
            Cheat::Town { town, side } => {
                a_side(side)?;
                let hex = self.map.towns.get(town).ok_or(Refusal::NoWay)?.hex;
                if self.enemy_on(hex, side) {
                    return Err(Refusal::TooClose);
                }
                self.overrun(hex, side);
                self.seize(town, side);
                self.look();
            }
            Cheat::Weather { sky } => {
                let all = [Sky::Normal, Sky::Hot, Sky::Storm, Sky::Rain];
                self.sky = *all.get(sky).ok_or(Refusal::NothingToDo)?;
            }
            Cheat::Reveal { side, on } => {
                self.bare[a_side(side)?] = on;
                self.look();
            }
            Cheat::Computer { side, on } => self.computer[a_side(side)?] = on,
            Cheat::End { result } => self.finish(result),
        }
        Ok(())
    }

    fn refit(&mut self, unit: usize) {
        let u = &mut self.units[unit];
        u.force = u.full;
        u.stock = u.carries();
        (u.broken, u.effort, u.cohesion, u.adrift) = (0.0, 0.0, 0.0, 0.0);
        (u.before_pasta, u.fed, u.warned) = (None, true, 0);
        if u.state == State::Broken {
            u.state = State::Resting;
        }
    }
}
