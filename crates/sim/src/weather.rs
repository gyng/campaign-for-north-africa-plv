//! One sky for each stage. Heat is everywhere. A storm or rain covers a third of the map, and rain
//! only the part of it near the sea. [29.0]
use crate::data::rules;
use crate::events::What;
use crate::game::Game;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum Sky {
    Normal,
    Hot,
    Storm,
    Rain,
}

impl Game {
    pub fn sky_at(&self, hex: usize) -> Sky {
        match self.sky {
            Sky::Storm | Sky::Rain
                if !rules().weather.wide && self.region(hex) != self.sky_region =>
            {
                Sky::Normal
            }
            Sky::Rain if self.map.from_sea[hex] > rules().weather.rain_reach => Sky::Normal,
            sky => sky,
        }
    }
    /// Whether transports can fly. They come from far away, so bad weather anywhere keeps them down. new
    pub(crate) fn flying(&self) -> bool {
        matches!(self.sky, Sky::Normal | Sky::Hot)
    }
    fn region(&self, hex: usize) -> usize {
        (hex % self.map.grid.cols) * 3 / self.map.grid.cols
    }
    /// The chance of each sky in a stage: those of its season, if the campaign has any.
    pub fn chances(&self, stage: u32) -> [f32; 4] {
        let s = self.scene();
        let season = s.seasons.iter().rfind(|s| s[0] <= stage as f32);
        season.map_or(s.weather, |&[_, a, b, c, d]| [a, b, c, d])
    }
    pub(crate) fn roll_weather(&mut self) {
        let chance = self.chances(self.stage());
        let mut x = self.rng.unit();
        let mut sky = Sky::Normal;
        for (c, s) in chance
            .into_iter()
            .zip([Sky::Normal, Sky::Hot, Sky::Storm, Sky::Rain])
        {
            if x < c {
                sky = s;
                break;
            }
            x -= c;
        }
        self.sky = sky;
        self.sky_region = self.rng.below(3);
        if sky != Sky::Normal {
            self.tell(
                What::Weather,
                2,
                0,
                sky as u8 as f32,
                self.sky_region as f32,
            );
        }
    }
}
