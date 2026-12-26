//! Guerrillas: people who rise in country that the enemy holds with too few troops. They cut roads and railways, rob dumps
//! and tell their side what they see. A campaign lists its bands, and one that lists none has nothing of this. new
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::supply::Base;

#[derive(Clone, Debug)]
pub struct Band {
    /// A row of `Rules::bands`.
    pub row: usize,
    /// Where they live.
    pub hex: usize,
    /// 0 when nobody has joined yet, and 1 when they are as many as the country can feed.
    pub strength: f32,
    /// The hex whose roads and rails they have cut, and the seconds until it is mended.
    pub cut: Option<(usize, f32)>,
}

impl Game {
    /// Those whose time has come. They start from nothing.
    pub(crate) fn rise(&mut self, stage: u32) {
        let r = rules();
        if !r.guerrillas.on {
            return;
        }
        for (row, b) in r.bands.iter().enumerate() {
            if b.scenario == self.scenario && b.stage == stage {
                self.bands.push(Band {
                    row,
                    hex: self.map.place(&b.at),
                    strength: 0.0,
                    cut: None,
                });
            }
        }
    }

    /// Points of the enemy's troops near a band.
    pub fn garrison(&self, band: usize) -> f32 {
        let b = &self.bands[band];
        let foe = 1 - rules().bands[b.row].side;
        let near = |hex: usize| self.map.grid.distance(hex, b.hex) <= rules().guerrillas.near;
        let there = self.units.iter().filter(|u| !u.gone && u.side == foe);
        there.filter(|u| near(u.hex)).map(|u| u.points()).sum()
    }

    /// They grow, or are hunted down, and now and then they strike.
    pub(crate) fn resist(&mut self, secs: f32) {
        let r = &rules().guerrillas;
        let part = secs / rules().time.stage_secs;
        for i in 0..self.bands.len() {
            let row = &rules().bands[self.bands[i].row];
            let (side, foe) = (row.side, 1 - row.side);
            let left = self.bands[i].cut.map(|(hex, wait)| (hex, wait - secs));
            // Whoever stands on the road mends it at once.
            self.bands[i].cut =
                left.filter(|&(hex, wait)| wait > 0.0 && self.held[hex] & (1 << foe) == 0);
            let hex = self.bands[i].hex;
            let guard = self.garrison(i) / r.calm;
            let grows = if self.country(hex) != foe as u8 {
                // They have gone home, or joined the army.
                -r.falls
            } else if guard < 1.0 {
                r.grow * row.keen * (1.0 - guard) * self.shelter(hex, side)
            } else {
                -r.falls
            };
            let b = &mut self.bands[i];
            b.strength = (b.strength + grows * part).clamp(0.0, 1.0);
            if b.strength < r.least || guard >= 1.0 || b.cut.is_some() {
                continue;
            }
            if self.rng.unit() < r.often * b.strength * part {
                self.ambush(i, side);
            }
        }
    }

    /// Whether a band lies so near to its enemy that it can tell of him.
    pub(crate) fn whispers(&self, side: usize) -> impl Iterator<Item = (usize, i32)> + '_ {
        let r = &rules().guerrillas;
        self.bands
            .iter()
            .filter(move |b| rules().bands[b.row].side == side && b.strength >= r.eyes)
            .map(|b| (b.hex, r.near))
    }

    /// Whether they have made a hex useless to the trucks and trains of a side.
    pub fn cut_off(&self, hex: usize, side: usize) -> bool {
        let band = self
            .bands
            .iter()
            .any(|b| rules().bands[b.row].side != side && b.cut.is_some_and(|c| c.0 == hex));
        band
    }

    fn ambush(&mut self, i: usize, side: usize) {
        let r = &rules().guerrillas;
        let (home, foe) = (self.bands[i].hex, 1 - side);
        // The news names them by their row in the catalogue.
        let name = self.bands[i].row as f32;
        let near = |hex: usize| self.map.grid.distance(hex, home) <= r.near;
        let dump = (0..self.dumps.len()).find(|&d| {
            let x = &self.dumps[d];
            let open = !x.gone && x.side == foe && !matches!(x.base, Base::Edge | Base::Depot);
            open && near(x.hex) && x.goods.iter().sum::<f32>() >= r.worth
        });
        // Nobody blows up a road under the eyes of a column, or in a town.
        let watched = |h: usize| (self.held[h] | self.beside[h]) & (1 << foe) != 0;
        let ways: Vec<usize> = (0..self.map.grid.len())
            .filter(|&h| near(h) && self.map.road[h] | self.map.rail[h] != 0)
            .filter(|&h| !watched(h) && self.map.town(h).is_none() && !self.barred(h, foe))
            .collect();
        let robs = self.rng.unit() < 0.5;
        if let Some(d) = dump.filter(|_| robs || ways.is_empty()) {
            let mut gone = 0.0;
            for g in &mut self.dumps[d].goods {
                gone += *g * r.harm;
                *g *= 1.0 - r.harm;
            }
            self.tell(What::Robbed, 2, self.dumps[d].hex, name, gone);
        } else if !ways.is_empty() {
            let hex = ways[(self.rng.unit() * ways.len() as f32) as usize % ways.len()];
            self.bands[i].cut = Some((hex, r.cut * rules().time.stage_secs));
            let rail = self.map.rail[hex] != 0;
            self.tell(What::Cut, 2, hex, name, rail as u8 as f32);
        } else {
            return;
        }
        self.bands[i].strength = (self.bands[i].strength - r.cost).max(0.0);
        self.bite(home, foe);
    }

    /// Mines and shots along the road cost the closest unit of the enemy some men, in a country that has `bite`.
    fn bite(&mut self, home: usize, foe: usize) {
        let r = &rules().guerrillas;
        if r.bite <= 0.0 {
            return;
        }
        let far = |u: usize| self.map.grid.distance(self.units[u].hex, home);
        let there = |u: &usize| !self.units[*u].gone && self.units[*u].side == foe;
        let who = (0..self.units.len())
            .filter(there)
            .min_by_key(|&u| (far(u), u));
        if let Some(u) = who.filter(|&u| far(u) <= 2 * r.near) {
            let men = &mut self.units[u].force[crate::unit::MEN];
            *men = (*men - r.bite).max(*men * 0.8);
        }
    }
}
