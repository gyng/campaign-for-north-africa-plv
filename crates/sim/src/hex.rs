//! Pointy-top hexes in offset rows. Odd rows sit half a hex to the right.

#[derive(Clone, Copy, Debug)]
pub struct Grid {
    pub cols: usize,
    pub rows: usize,
}

/// Width of a hex is 1, so rows are this far apart.
pub const ROW: f32 = 0.866_025_4;

impl Grid {
    pub fn len(&self) -> usize {
        self.cols * self.rows
    }
    pub fn is_empty(&self) -> bool {
        self.len() == 0
    }
    /// Middle of a hex on the flat map.
    pub fn centre(&self, h: usize) -> (f32, f32) {
        let (c, r) = (h % self.cols, h / self.cols);
        (c as f32 + 0.5 * (r % 2) as f32, r as f32 * ROW)
    }
    /// The hex nearest a point.
    pub fn at(&self, x: f32, z: f32) -> Option<usize> {
        let row = (z / ROW).round();
        let mut best = (f32::MAX, None);
        for r in [row - 1.0, row, row + 1.0] {
            if r < 0.0 || r >= self.rows as f32 {
                continue;
            }
            let r = r as usize;
            let c = (x - 0.5 * (r % 2) as f32).round();
            if c < 0.0 || c >= self.cols as f32 {
                continue;
            }
            let h = r * self.cols + c as usize;
            let (hx, hz) = self.centre(h);
            let d = (hx - x) * (hx - x) + (hz - z) * (hz - z);
            if d < best.0 {
                best = (d, Some(h));
            }
        }
        best.1
    }
    /// The six neighbours, clockwise from the east. `None` is off the map.
    pub fn around(&self, h: usize) -> [Option<usize>; 6] {
        let (c, r) = ((h % self.cols) as i32, (h / self.cols) as i32);
        let odd = r & 1;
        let steps = [
            (1, 0),
            (odd, 1),
            (odd - 1, 1),
            (-1, 0),
            (odd - 1, -1),
            (odd, -1),
        ];
        steps.map(|(dc, dr)| {
            let (c, r) = (c + dc, r + dr);
            let inside = c >= 0 && r >= 0 && c < self.cols as i32 && r < self.rows as i32;
            inside.then(|| r as usize * self.cols + c as usize)
        })
    }
    /// `around` for the whole map in one list, for searches that ask very often. `u32::MAX` is off the map.
    pub fn neighbours(&self) -> Vec<u32> {
        let all = (0..self.len()).flat_map(|h| self.around(h));
        all.map(|n| n.map_or(u32::MAX, |n| n as u32)).collect()
    }
    /// Which side of `a` faces its neighbour `b`.
    pub fn side(&self, a: usize, b: usize) -> Option<usize> {
        self.around(a).iter().position(|&n| n == Some(b))
    }
    /// Every hex within `far` of this one, a stretch of each row. The same hexes as those with that `distance`.
    pub fn disc(&self, h: usize, far: i32) -> impl Iterator<Item = std::ops::Range<usize>> {
        let (cols, rows) = (self.cols as i32, self.rows as i32);
        let (c, r) = (h as i32 % cols, h as i32 / cols);
        let slant = |r: i32| (r - (r & 1)) / 2;
        let q = c - slant(r);
        let near = (r - far).max(0)..(r + far + 1).min(rows);
        near.map(move |row| {
            let dr = row - r;
            let first = q + (-far).max(-far - dr) + slant(row);
            let last = q + far.min(far - dr) + slant(row);
            let (first, end) = (first.clamp(0, cols), (last + 1).clamp(0, cols));
            (row * cols + first) as usize..(row * cols + end) as usize
        })
    }
    pub fn distance(&self, a: usize, b: usize) -> i32 {
        let cube = |h: usize| {
            let (c, r) = ((h % self.cols) as i32, (h / self.cols) as i32);
            let q = c - (r - (r & 1)) / 2;
            (q, r)
        };
        let ((q1, r1), (q2, r2)) = (cube(a), cube(b));
        let (dq, dr) = (q1 - q2, r1 - r2);
        (dq.abs() + dr.abs() + (dq + dr).abs()) / 2
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_disc_is_every_hex_within_that_distance() {
        let grid = Grid { cols: 13, rows: 11 };
        for h in 0..grid.len() {
            for far in 0..7 {
                let disc: Vec<usize> = grid.disc(h, far).flatten().collect();
                let near = (0..grid.len()).filter(|&o| grid.distance(h, o) <= far);
                assert_eq!(disc, near.collect::<Vec<_>>(), "{far} from {h}");
            }
        }
    }
}
