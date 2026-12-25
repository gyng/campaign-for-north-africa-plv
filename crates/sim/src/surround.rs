//! The computer shuts in the quarters of a city that others attack: whoever is cut off there has less of the houses, no shells
//! and no way out. One or two units that the assault can spare stand across what is still open. new
use crate::brain::{Foe, Why};
use crate::command::Command;
use crate::data::*;
use crate::game::Game;
use crate::unit::*;

/// The largest group of quarters that it tries to shut in, the units it spends on one, and how far they come from.
const POCKET: usize = 3;
const SPARE: usize = 2;
const REACH: i32 = 5;
/// Among fewer houses than this a plain assault is quicker.
const DENSE: usize = 2;

impl Game {
    /// Where a unit stands or goes to bar a way out, and of which quarter.
    pub(crate) fn rings(&self, u: usize) -> Option<(usize, usize)> {
        let it = self.plans.rings.iter().find(|r| r.0 == u);
        it.map(|&(_, at, of)| (at, of))
    }

    /// Looks for spare units to shut in the quarters that are fought for. The assault has had its pick before.
    pub(crate) fn surround(&mut self, side: usize, mine: &[usize], posts: &[usize], foes: &[Foe]) {
        let grid = self.map.grid;
        let known = |h: usize| foes.iter().any(|f| f.hex == h);
        let quarters: Vec<usize> = (0..self.map.towns.len())
            .filter(|&t| self.owner[t] != side)
            .map(|t| self.map.towns[t].hex)
            .filter(|&h| {
                self.quarter(h)
                    .is_some_and(|t| self.map.towns[t].streets >= DENSE)
            })
            .filter(|&h| known(h))
            .collect();
        let fit = |g: &Game, u: usize, at: usize| {
            let unit = &g.units[u];
            let near = foes.iter().filter(|f| grid.distance(f.hex, at) <= 1);
            let danger: f32 = near.map(|f| f.attack).sum();
            !unit.gone
                && unit.can_act()
                && unit.cohesion > -10.0
                && unit.has(AMMO) > 0.3
                && danger < unit.defence() * 2.0
        };
        // Those who are no longer needed there, or can no longer stay.
        let mut rings = std::mem::take(&mut self.plans.rings);
        rings.retain(|&(u, at, of)| {
            self.units[u].side != side
                || (mine.contains(&u) && quarters.contains(&of) && !known(at) && fit(self, u, at))
        });
        self.plans.rings = rings;
        for &quarter in &quarters {
            let beside = |g: &Game, u: usize| grid.distance(g.units[u].hex, quarter) <= 1;
            // Nobody is shut in before somebody is there to storm it.
            if !mine.iter().any(|&u| beside(self, u)) {
                continue;
            }
            // The quarter with those next to it that they hold as well.
            let mut pocket = vec![quarter];
            let mut i = 0;
            while i < pocket.len() && pocket.len() <= POCKET {
                for n in self.joined(pocket[i]) {
                    if known(n) && !pocket.contains(&n) {
                        pocket.push(n);
                    }
                }
                i += 1;
            }
            if pocket.len() > POCKET {
                continue;
            }
            let spent = |g: &Game| {
                let there = g.plans.rings.iter();
                there
                    .filter(|r| g.units[r.0].side == side && pocket.contains(&r.2))
                    .count()
            };
            while spent(self) < SPARE {
                // Where all of ours stand or are sent to stand, but not where they merely pass.
                let stand: Vec<usize> = (mine.iter())
                    .map(|&u| self.rings(u).map_or(self.units[u].hex, |r| r.0))
                    .collect();
                let mut open: Vec<usize> = pocket.iter().flat_map(|&h| self.joined(h)).collect();
                open.sort_unstable();
                open.dedup();
                open.retain(|&n| {
                    self.firm(n)
                        && !pocket.contains(&n)
                        && stand.iter().all(|&h| grid.distance(h, n) > 1)
                });
                if open.is_empty() {
                    break;
                }
                let shuts = |h: usize| open.iter().filter(|&&n| grid.distance(h, n) <= 1).count();
                let mut spots: Vec<usize> = open.iter().flat_map(|&h| self.joined(h)).collect();
                spots.extend(&open);
                spots.sort_unstable();
                spots.dedup();
                spots.retain(|&h| self.firm(h) && !known(h));
                let most = spots.iter().map(|&h| shuts(h)).max().unwrap_or(0);
                // With those that are left it could not be closed. Then all are better used in the assault.
                if most * (SPARE - spent(self)) < open.len() {
                    break;
                }
                let free = |u: usize| {
                    self.rings(u).is_none()
                        && self.at_hand(u)
                        && self.units[u].state != State::Attacking
                };
                let mut best: Option<(i32, usize, usize)> = None;
                for (&u, &post) in mine.iter().zip(posts) {
                    let hex = self.units[u].hex;
                    if !free(u) || self.guards(u, post) || grid.distance(hex, quarter) > REACH {
                        continue;
                    }
                    // Whoever is next to it is there for the assault.
                    if beside(self, u) {
                        continue;
                    }
                    for &h in spots.iter().filter(|&&h| shuts(h) == most) {
                        let far = grid.distance(hex, h);
                        let better = best.is_none_or(|b| (far, u, h) < b);
                        if better
                            && fit(self, u, h)
                            && self.room(h, side, self.units[u].size, u)
                            && self.route(u, hex, h).is_some()
                        {
                            best = Some((far, u, h));
                        }
                    }
                }
                let Some((_, u, to)) = best else { break };
                let unit = u;
                if self.units[u].hex != to {
                    let pace = Pace::March;
                    let _ = self.command(side, Command::Pace { unit, pace });
                    if self.command(side, Command::Move { unit, to }).is_err() {
                        break;
                    }
                }
                self.plans.rings.push((u, to, quarter));
            }
        }
        for (u, at, _) in self.plans.rings.clone() {
            if self.units[u].side != side || self.units[u].state == State::Attacking {
                continue;
            }
            let unit = &self.units[u];
            if unit.hex != at && unit.goal.is_none() && unit.order.is_none() {
                let _ = self.command(side, Command::Move { unit: u, to: at });
            }
            self.plans.why[u] = (Why::Surrounds, [0.0; 2]);
        }
    }
}
