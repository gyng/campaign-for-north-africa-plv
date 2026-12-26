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
    /// `a` is the unit, `b` a row of `WORKS`.
    WorkDone,
    /// `a` is the unit that ran into a minefield, `b` its side.
    Mines,
    /// The same, and there was nothing in the ground.
    FalseMines,
    /// `a` is points of prisoners who got away, `b` their side.
    Freed,
    /// `a` is the unit: its training is done.
    Trained,
    /// Warships shell the coast. `a` is their side.
    Fleet,
    /// `a` is the side of the raiders. `b` is 1 when a dump burns, 2 when they got the leader, 0 when they were caught.
    Raid,
    /// `a` is a unit that a patrol has counted, `b` its side.
    Scouted,
    /// Dummy tanks were found out. `a` is their side.
    Unmasked,
    /// `a` is the town, `b` 1 for a spoiled well and 0 for a good one.
    Well,
    /// A squadron fires at another. `a` is the one, `b` the other.
    SeaFight,
    /// `a` is a squadron, `b` 0 when it was sunk and 1 when it has left for another sea.
    ShipsLost,
    /// Guerrillas have cut a road, or a railway if `b` is 1. `a` is the band.
    Cut,
    /// They have carried off goods from a dump. `a` is the band, `b` the tons.
    Robbed,
    /// An event of the campaign. `a` is a row of `Rules::happenings`.
    Happened,
    /// `a` is the unit that helicopters have put down.
    FlownIn,
    /// A side has a whole point of helicopters less. `a` is what it has left, `b` the side.
    HelisLost,
    /// Aircraft have hit a unit. `a` is the unit, `b` the share of it that bombs have destroyed so far.
    Bombed,
    /// `a` is the unit whose gun has jammed.
    Jammed,
    /// `a` is a mob of animals that has left the district, `b` its side.
    Quit,
    /// Bombs have cratered an airfield. `a` is a row of `Aloft::fields`, `b` the side that has it.
    FieldHit,
    /// An airfield was overrun with aircraft on it. `a` is how many, `b` the side that lost them.
    FieldLost,
}
pub const EVENTS: [&str; 44] = [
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
    "workDone",
    "mines",
    "falseMines",
    "freed",
    "trained",
    "fleet",
    "raid",
    "scouted",
    "unmasked",
    "well",
    "seaFight",
    "shipsLost",
    "cut",
    "robbed",
    "happened",
    "flownIn",
    "helisLost",
    "bombed",
    "jammed",
    "quit",
    "fieldHit",
    "fieldLost",
];

/// A round of a fight with its dice. There is one for each `What::Round`, in the same order.
#[derive(Clone, Copy, Debug)]
pub struct Rolled {
    pub hex: usize,
    /// Who attacks.
    pub side: usize,
    pub edge: f32,
    /// What it cost the attacker and the defender, in percent.
    pub hurt: [f32; 2],
    /// See `Battle::dice` and `Battle::need`.
    pub dice: [f32; 3],
    pub need: f32,
}

#[derive(Clone, Copy, Debug)]
pub struct Event {
    pub what: What,
    /// Whose news it is: 0, 1, or 2 for both.
    pub side: usize,
    pub hex: usize,
    pub a: f32,
    pub b: f32,
}
