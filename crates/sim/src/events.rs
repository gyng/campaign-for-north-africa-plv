//! Things worth telling the player about. The client words them.

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum What {
    /// `a` is the town, `b` the side that has it now.
    TownTaken,
    /// `a` is the unit.
    Arrived,
    /// A round of a fight. `a` and `b` are the losses of attacker and defender, in percent.
    Round,
    Retreat,
    Destroyed,
    Surrendered,
    /// `a` is the dump's town plus one, or none. `b` the side that lost it.
    DumpTaken,
    DumpFounded,
    DumpBlown,
    /// `a` is truck points lost.
    ColumnLost,
    /// `a` is tons landed, `b` tons sunk.
    ShipsIn,
    /// `a` is the weather, `b` where.
    Weather,
    NoFuel,
    NoAmmo,
    NoWater,
    NoPasta,
    /// `a` is the unit: it is close to breaking.
    Wavering,
    PortHit,
    Over,
    /// `a` is the unit: it has been sent to another front.
    Left,
    /// `a` is the unit: it has other tanks now.
    Rearmed,
    /// `a` is the unit: it has nothing to eat.
    NoFood,
}
pub const EVENTS: [&str; 22] = [
    "town",
    "arrived",
    "round",
    "retreat",
    "destroyed",
    "surrendered",
    "dumpTaken",
    "dumpFounded",
    "dumpBlown",
    "columnLost",
    "ships",
    "weather",
    "noFuel",
    "noAmmo",
    "noWater",
    "noPasta",
    "wavering",
    "portHit",
    "over",
    "left",
    "rearmed",
    "noFood",
];

#[derive(Clone, Copy, Debug)]
pub struct Event {
    pub what: What,
    /// Whose news it is: 0, 1, or 2 for both.
    pub side: usize,
    pub hex: usize,
    pub a: f32,
    pub b: f32,
}
