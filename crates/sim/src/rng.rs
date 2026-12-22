//! Xorshift. The state lives in the game, so a seed and a command log replay exactly.
#[derive(Clone)]
pub struct Rng(u32);

impl Rng {
    pub fn new(seed: u32) -> Self {
        // Scramble, so neighbouring seeds do not start alike.
        let mut s = seed.wrapping_add(0x9E37_79B9);
        s = (s ^ (s >> 16)).wrapping_mul(0x85EB_CA6B);
        s = (s ^ (s >> 13)).wrapping_mul(0xC2B2_AE35);
        Self((s ^ (s >> 16)).max(1))
    }
    pub fn state(&self) -> u32 {
        self.0
    }
    pub fn roll(&mut self) -> u32 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 17;
        self.0 ^= self.0 << 5;
        self.0
    }
    /// 0 up to, but not including, 1.
    pub fn unit(&mut self) -> f32 {
        (self.roll() >> 8) as f32 / 16_777_216.0
    }
    pub fn range(&mut self, lo: f32, hi: f32) -> f32 {
        lo + (hi - lo) * self.unit()
    }
    pub fn below(&mut self, n: usize) -> usize {
        (self.roll() as usize) % n.max(1)
    }
}
