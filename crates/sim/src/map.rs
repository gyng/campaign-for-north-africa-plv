//! The ground: what each hex is, and the roads, tracks and rails that join them.
use crate::data::{rules, Rules, TERRAINS};
use crate::hex::{Grid, ROW};

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum Terrain {
    Sea,
    Clear,
    Gravel,
    Rough,
    Mountain,
    Sand,
    Marsh,
    Delta,
    Cliff,
    Wadi,
    Jungle,
    Wood,
    Paddy,
    /// Too deep for vehicles, but for a bridge.
    River,
}
use Terrain::*;
const ALL: [Terrain; 14] = [
    Sea, Clear, Gravel, Rough, Mountain, Sand, Marsh, Delta, Cliff, Wadi, Jungle, Wood, Paddy,
    River,
];

#[derive(Clone)]
pub struct Town {
    pub hex: usize,
    pub port: f32,
    pub levels: f32,
    pub fort: f32,
    pub size: usize,
    /// How dense its houses are, 0 to 3. Above 0 it is fought for as in `streets.rs`.
    pub streets: usize,
    /// The wheat that was sown there, or 0. See `wild.rs`.
    pub wheat: f32,
    pub oasis: bool,
    pub worth: f32,
}

#[derive(Clone)]
pub struct Map {
    pub grid: Grid,
    pub terrain: Vec<Terrain>,
    /// Six bits a hex, one for each side the way leaves by.
    pub road: Vec<u8>,
    pub track: Vec<u8>,
    pub rail: Vec<u8>,
    pub towns: Vec<Town>,
    /// Hexes to the nearest sea, up to 255.
    pub from_sea: Vec<u8>,
    /// On water that joins a theatre's river, and on the banks: the row of `river` of the nearest town. 255 is elsewhere.
    pub stream: Vec<u8>,
    /// Water that can freeze, and rivers. Empty in a country without ice. See `[ice]`.
    pub shallow: Vec<bool>,
    /// Whose armies stay out of each hex, a bit for each side. Empty where no frontier is closed.
    pub(crate) closed: Vec<u8>,
    /// Which island each hex of land is on. Empty where that does not matter. See `[sealift] islands`.
    isle: Vec<u16>,
    /// The town on each hex, plus one.
    town_at: Vec<u8>,
}

fn inside(points: &[[f32; 2]], lon: f32, lat: f32) -> bool {
    let mut odd = false;
    let mut b = points[points.len() - 1];
    for &a in points {
        if (a[1] > lat) != (b[1] > lat) && lon < (b[0] - a[0]) * (lat - a[1]) / (b[1] - a[1]) + a[0]
        {
            odd = !odd;
        }
        b = a;
    }
    odd
}

impl Map {
    fn measure_sea(&mut self) {
        let mut edge: Vec<usize> = (0..self.grid.len())
            .filter(|&h| self.terrain[h] == Sea)
            .collect();
        self.leave_lakes(&mut edge);
        for &h in &edge {
            self.from_sea[h] = 0;
        }
        for far in 1..255 {
            let next: Vec<usize> = edge
                .iter()
                .flat_map(|&h| self.grid.around(h))
                .flatten()
                .collect();
            edge.clear();
            for h in next {
                if self.from_sea[h] == 255 {
                    self.from_sea[h] = far;
                    edge.push(h);
                }
            }
        }
    }
    /// Keeps only the waters that are large enough for warships. new
    fn leave_lakes(&self, sea: &mut Vec<usize>) {
        let least = rules().fleet.lake;
        if least == 0 {
            return;
        }
        let mut seen = vec![false; self.grid.len()];
        let mut open = vec![];
        for &h in sea.iter() {
            if seen[h] {
                continue;
            }
            seen[h] = true;
            let mut water = vec![h];
            let mut i = 0;
            while i < water.len() {
                for n in self.grid.around(water[i]).into_iter().flatten() {
                    if self.terrain[n] == Sea && !seen[n] {
                        seen[n] = true;
                        water.push(n);
                    }
                }
                i += 1;
            }
            if water.len() >= least {
                open.extend(water);
            }
        }
        *sea = open;
    }
    fn find_islands(&mut self) {
        if !rules().sealift.islands {
            return;
        }
        let mut isle = vec![0; self.grid.len()];
        let mut count = 0;
        for start in 0..self.grid.len() {
            if isle[start] != 0 || !self.is_land(start) {
                continue;
            }
            count += 1;
            isle[start] = count;
            let mut line = vec![start];
            while let Some(h) = line.pop() {
                for n in self.grid.around(h).into_iter().flatten() {
                    if isle[n] == 0 && self.is_land(n) {
                        isle[n] = count;
                        line.push(n);
                    }
                }
            }
        }
        self.isle = isle;
    }
    /// Whether only water lies between two places.
    pub(crate) fn apart(&self, a: usize, b: usize) -> bool {
        !self.isle.is_empty() && self.isle[a] != self.isle[b]
    }
    fn find_shallows(&mut self) {
        let ice = &rules().ice;
        if ice.from == 0 {
            return;
        }
        let near = |h: usize| {
            let disc = self.grid.disc(h, i32::from(ice.reach));
            disc.into_iter().flatten().any(|n| self.terrain[n] != Sea)
        };
        self.shallow = (0..self.grid.len())
            .map(|h| match self.terrain[h] {
                River => true,
                Sea => near(h),
                _ => false,
            })
            .collect();
    }
    /// Out from every river town at once, over water alone, and then one hex up the banks.
    fn follow_river(&mut self) {
        let mut line = std::collections::VecDeque::new();
        for (i, key) in rules().place.river.iter().enumerate() {
            let hex = self.place(key);
            self.stream[hex] = i as u8;
            line.push_back(hex);
        }
        let mut wet = vec![];
        while let Some(h) = line.pop_front() {
            wet.push(h);
            for n in self.grid.around(h).into_iter().flatten() {
                if self.stream[n] == 255 && matches!(self.terrain[n], Sea | River) {
                    self.stream[n] = self.stream[h];
                    line.push_back(n);
                }
            }
        }
        for h in wet {
            for n in self.grid.around(h).into_iter().flatten() {
                if self.stream[n] == 255 {
                    self.stream[n] = self.stream[h];
                }
            }
        }
    }
    pub fn new() -> Map {
        let r = rules();
        let grid = Grid {
            cols: r.map.cols,
            rows: r.map.rows,
        };
        let mut map = Map {
            grid,
            terrain: vec![Sea; grid.len()],
            road: vec![0; grid.len()],
            track: vec![0; grid.len()],
            rail: vec![0; grid.len()],
            towns: vec![],
            from_sea: vec![255; grid.len()],
            stream: vec![255; grid.len()],
            shallow: vec![],
            closed: vec![],
            isle: vec![],
            town_at: vec![0; grid.len()],
        };
        if !r.closed.is_empty() {
            map.closed = vec![0; grid.len()];
        }
        for h in 0..grid.len() {
            let (x, z) = grid.centre(h);
            let (lon, lat) = (
                r.map.west + x * r.map.hex_km / r.map.km_lon,
                r.map.north - z * r.map.hex_km / r.map.km_lat,
            );
            for c in r.closed.iter().filter(|c| inside(&c.points, lon, lat)) {
                map.closed[h] |= 1 << c.side;
            }
            if inside(&r.land.points, lon, lat) {
                map.terrain[h] = Clear;
                for g in &r.ground {
                    if inside(&g.points, lon, lat) {
                        map.terrain[h] = kind(&g.kind);
                    }
                }
            }
        }
        map.measure_sea();
        for (lines, terrain) in [(&r.wadis, Wadi), (&r.cliffs, Cliff), (&r.rivers, River)] {
            for line in lines {
                for pair in line.points.windows(2) {
                    let ends = (point(r, pair[0]), point(r, pair[1]));
                    for h in map.line(ends.0, ends.1) {
                        if map.terrain[h] != Sea {
                            map.terrain[h] = terrain;
                        }
                    }
                }
            }
        }
        for (i, (_, t)) in r.towns.iter().enumerate() {
            let hex = map.ashore(point(r, t.at));
            // A port has its feet in the water: the nearest land hex with the sea or a wide river beside it.
            let hex = if t.port > 0.0 { map.coast(hex) } else { hex };
            if !t.bare && map.terrain[hex] != Delta {
                map.terrain[hex] = Clear;
            }
            map.town_at[hex] = i as u8 + 1;
            map.towns.push(Town {
                hex,
                port: t.port,
                levels: t.levels,
                fort: t.fort,
                size: t.size,
                streets: t.streets,
                wheat: t.wheat,
                oasis: t.oasis,
                worth: t.worth,
            });
        }
        map.follow_river();
        map.find_shallows();
        map.find_islands();
        for w in &r.ways {
            let stops: Vec<usize> = w.stops.iter().map(|s| map.place(s)).collect();
            for pair in stops.windows(2) {
                let path = map.trace(pair[0], pair[1]);
                for step in path.windows(2) {
                    map.join(&w.kind, step[0], step[1]);
                }
            }
        }
        map
    }

    /// The hex of water at a place, or the nearest one to it.
    pub fn water(&self, name: &str) -> usize {
        let at = match name.strip_prefix('@') {
            Some(at) => {
                let mut n = at
                    .split(',')
                    .map(|v| v.trim().parse::<f32>().unwrap_or(0.0));
                point(rules(), [n.next().unwrap_or(0.0), n.next().unwrap_or(0.0)])
            }
            None => self.grid.centre(self.place(name)),
        };
        let at = self.grid.at(at.0, at.1).unwrap_or(0);
        (0..self.grid.len())
            .filter(|&h| !self.is_land(h))
            .min_by_key(|&h| (self.grid.distance(h, at), h))
            .unwrap_or(at)
    }
    /// The town that a place names, if it is one.
    pub fn town_key(&self, name: &str) -> Option<usize> {
        rules().towns.iter().position(|(k, _)| k == name)
    }
    /// A town by its key, or `@longitude,latitude`.
    pub fn place(&self, name: &str) -> usize {
        let r = rules();
        if let Some(at) = name.strip_prefix('@') {
            let mut n = at.split(',').map(|v| {
                v.trim()
                    .parse::<f32>()
                    .expect("a place is @longitude,latitude")
            });
            return self.ashore(point(r, [n.next().unwrap_or(0.0), n.next().unwrap_or(0.0)]));
        }
        self.towns[r
            .towns
            .iter()
            .position(|(k, _)| k == name)
            .unwrap_or_else(|| panic!("no town {name}"))]
        .hex
    }
    pub fn town(&self, h: usize) -> Option<usize> {
        (self.town_at[h] as usize).checked_sub(1)
    }
    pub fn is_land(&self, h: usize) -> bool {
        self.terrain[h] != Sea
    }
    /// Whether ships can come alongside, from the sea or up a wide river.
    pub fn seaside(&self, h: usize) -> bool {
        self.grid
            .around(h)
            .iter()
            .flatten()
            .any(|&n| matches!(self.terrain[n], Sea | River))
    }

    fn join(&mut self, kind: &str, a: usize, b: usize) {
        let (Some(i), Some(j)) = (self.grid.side(a, b), self.grid.side(b, a)) else {
            return;
        };
        let layer = match kind {
            "road" => &mut self.road,
            "track" => &mut self.track,
            _ => &mut self.rail,
        };
        layer[a] |= 1 << i;
        layer[b] |= 1 << j;
    }
    /// The nearest hex that is land.
    fn ashore(&self, (x, z): (f32, f32)) -> usize {
        self.nearest(x, z, |h| self.terrain[h] != Sea)
    }
    fn coast(&self, from: usize) -> usize {
        let (x, z) = self.grid.centre(from);
        self.nearest(x, z, |h| {
            !matches!(self.terrain[h], Sea | River) && self.seaside(h) && self.town_at[h] == 0
        })
    }
    fn nearest(&self, x: f32, z: f32, good: impl Fn(usize) -> bool) -> usize {
        let far = |h: usize| {
            let (a, b) = self.grid.centre(h);
            (a - x) * (a - x) + (b - z) * (b - z)
        };
        (0..self.grid.len())
            .filter(|&h| good(h))
            .min_by(|&a, &b| far(a).total_cmp(&far(b)))
            .unwrap_or(0)
    }
    fn line(&self, a: (f32, f32), b: (f32, f32)) -> Vec<usize> {
        let far = (b.0 - a.0).abs().max((b.1 - a.1).abs() / ROW);
        let n = (far * 3.0) as usize + 1;
        let mut out: Vec<usize> = (0..=n)
            .filter_map(|i| {
                let t = i as f32 / n as f32;
                self.grid.at(a.0 + (b.0 - a.0) * t, a.1 + (b.1 - a.1) * t)
            })
            .collect();
        out.dedup();
        out
    }
    /// A way over land that keeps close to the straight line between two hexes.
    fn trace(&self, a: usize, b: usize) -> Vec<usize> {
        let cost = |_: usize, h: usize, _: usize| match self.terrain[h] {
            Sea => None,
            Cliff | Mountain | Marsh | River => Some(1.6),
            _ => Some(1.0),
        };
        crate::path::find(&self.grid, a, b, 1.0, cost).unwrap_or_default()
    }
}

impl Default for Map {
    fn default() -> Self {
        Map::new()
    }
}

pub fn point(r: &Rules, [lon, lat]: [f32; 2]) -> (f32, f32) {
    let m = &r.map;
    (
        (lon - m.west) * m.km_lon / m.hex_km,
        (m.north - lat) * m.km_lat / m.hex_km,
    )
}
fn kind(name: &str) -> Terrain {
    ALL[TERRAINS
        .iter()
        .position(|t| *t == name)
        .unwrap_or_else(|| panic!("no terrain {name}"))]
}
