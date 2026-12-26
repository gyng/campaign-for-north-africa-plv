//! An air war with airfields, for campaigns that list their aircraft: `[sky.CAMPAIGN]` and `[airfield.CAMPAIGN.*]`. Fighters and
//! bombers fly from real fields, only so far, and are lost and replaced. Who has the sky is asked at each place, and all that
//! aircraft do is worth more under one's own. The staff share them out, move them and pick what to bomb, and a player can name
//! up to three targets. In all other wars `air.rs` counts wings as ever, and nothing here happens. new
use crate::air::Mission;
use crate::command::Refusal;
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::weather::Sky;

/// A point on the flat map. A hex is 1 wide.
pub type Spot = (f32, f32);
pub const FIGHTERS: usize = 0;
pub const BOMBERS: usize = 1;
/// Bombers that work over the sea. They may be based far from the others.
pub const SEA: usize = 2;
/// The share of a side's fighters and bombers that goes to a job is counted in tenths.
pub const SHARES: usize = 10;
/// Targets that one side can have at once.
pub const TASKS: usize = 3;

/// What aircraft can be sent against. The numbers are those of the order.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum Aim {
    Unit,
    /// Columns on the roads round a hex.
    Road,
    Port,
    /// A row of `Aloft::fields`.
    Field,
    /// Who and what is in a town.
    Town,
}
pub const AIMS: [&str; 5] = ["unit", "road", "port", "field", "town"];
const ALL: [Aim; 5] = [Aim::Unit, Aim::Road, Aim::Port, Aim::Field, Aim::Town];

/// A target that a side has.
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct Task {
    pub aim: Aim,
    pub at: usize,
    /// Whether the player named it. The staff change their own ones as they like.
    pub chosen: bool,
}

#[derive(Clone, Debug)]
pub struct Field {
    /// A row of `Rules::airfields`.
    pub row: usize,
    /// Who holds it.
    pub side: usize,
    pub spot: Spot,
    /// The share of its room that craters leave.
    pub fit: f32,
    /// Seconds until those who took it can use it.
    pub wait: f32,
    /// Aircraft there: fighters, bombers, and bombers for the sea. Then those that the staff want there.
    pub there: [f32; 3],
    pub plan: [f32; 3],
}

/// The aircraft of one side.
#[derive(Clone, Default, Debug)]
pub struct Wing {
    /// Fighters, bombers, and bombers for the sea that found no field near enough, or are on their way to one.
    pub rear: [f32; 3],
    /// Fighters and bombers that it should have.
    pub full: [f32; 2],
    /// Aircraft lost so far: in fights, to guns, on the ground, and worn out.
    pub lost: [f32; 4],
    pub tasks: Vec<Task>,
}

/// Everything that a war with airfields has.
#[derive(Clone, Default, Debug)]
pub struct Aloft {
    pub on: bool,
    pub fields: Vec<Field>,
    pub sides: [Wing; 2],
    /// Where the armies meet.
    pub front: Spot,
}

fn apart(a: Spot, b: Spot) -> f32 {
    let (x, z) = (a.0 - b.0, a.1 - b.1);
    (x * x + z * z).sqrt()
}
/// The share of the aircraft that is over a place so many hexes away: all up to half of what they can fly, a quarter at the end.
pub fn reaching(far: f32, reach: f32) -> f32 {
    if far > reach {
        0.0
    } else {
        (1.0 - 0.75 * (far - reach / 2.0) / (reach / 2.0)).min(1.0)
    }
}

impl Aloft {
    pub fn new(scenario: usize) -> Aloft {
        let r = rules();
        let Some(sky) = r.scenarios[scenario].sky.as_ref().filter(|_| r.airwar.on) else {
            return Aloft::default();
        };
        let rows = r
            .airfields
            .iter()
            .enumerate()
            .filter(|f| f.1.scenario == scenario);
        let fields = rows.map(|(row, f)| Field {
            row,
            side: f.side,
            spot: crate::map::point(r, f.at),
            fit: 1.0,
            wait: 0.0,
            there: [0.0; 3],
            plan: [0.0; 3],
        });
        Aloft {
            on: true,
            fields: fields.collect(),
            sides: [0, 1].map(|s| Wing {
                rear: [sky.fighters[s], sky.bombers[s], 0.0].map(|n| n * sky.start[s]),
                full: [sky.fighters[s], sky.bombers[s]],
                ..Default::default()
            }),
            front: (0.0, 0.0),
        }
    }
    /// How many of a kind a side has, wherever they are.
    pub fn count(&self, side: usize, kind: usize) -> f32 {
        let mine = self.fields.iter().filter(|f| f.side == side);
        self.sides[side].rear[kind] + mine.map(|f| f.there[kind]).sum::<f32>()
    }
    /// Its fighters and its bombers.
    pub fn have(&self, side: usize) -> [f32; 2] {
        let n = |kind| self.count(side, kind);
        [n(FIGHTERS), n(BOMBERS) + n(SEA)]
    }
    /// Takes a share of one kind away, wherever they are.
    fn thin(&mut self, side: usize, kind: usize, share: f32) {
        let left = 1.0 - share.clamp(0.0, 1.0);
        self.sides[side].rear[kind] *= left;
        for f in self.fields.iter_mut().filter(|f| f.side == side) {
            f.there[kind] *= left;
        }
    }
}

impl Game {
    fn sky_row(&self) -> Option<&'static SkyRow> {
        rules().scenarios[self.scenario]
            .sky
            .as_ref()
            .filter(|_| self.aloft.on)
    }
    pub(crate) fn spot(&self, hex: usize) -> Spot {
        self.map.grid.centre(hex)
    }
    /// The hex of a field, unless it lies beyond the map.
    pub fn field_hex(&self, field: usize) -> Option<usize> {
        let row = &rules().airfields[self.aloft.fields.get(field)?.row];
        row.town.map(|t| self.map.towns[t].hex)
    }
    /// Whether a field is built and nobody waits for it to be cleared.
    pub fn usable(&self, field: usize) -> bool {
        let f = &self.aloft.fields[field];
        self.stage() >= rules().airfields[f.row].stage && f.wait <= 0.0
    }
    /// Which part of a side's aircraft can fly now. Events change how many do, and the weather keeps some down.
    fn up(&self, side: usize) -> f32 {
        let first = self.scene().wings[side] as f32;
        let sent = if first > 0.0 {
            self.wings_of(side) as f32 / first
        } else {
            1.0
        };
        sent * match self.sky {
            Sky::Storm | Sky::Rain => 0.6,
            _ => 1.0,
        }
    }
    /// Aircraft of one kind that a side has over a place.
    fn over(&self, side: usize, kind: usize, at: Spot) -> f32 {
        let Some(sky) = self.sky_row() else {
            return 0.0;
        };
        let reach = sky.reach[side][kind.min(BOMBERS)] / rules().map.hex_km;
        let mine = self
            .aloft
            .fields
            .iter()
            .filter(|f| f.side == side && f.there[kind] > 0.0);
        let there = mine.map(|f| f.there[kind] * f.fit * reaching(apart(f.spot, at), reach));
        there.sum::<f32>() * self.up(side)
    }
    /// Its fighters over a place, by what they are worth.
    fn punch(&self, side: usize, at: Spot) -> f32 {
        let worth = self.sky_row().map_or(1.0, |s| s.worth[side]);
        self.over(side, FIGHTERS, at) * worth
    }
    /// How much of the sky over a place a side has, from 0 to 1. Half where nobody flies.
    pub fn sky_share(&self, side: usize, at: Spot) -> f32 {
        let (ours, theirs) = (self.punch(side, at), self.punch(1 - side, at));
        if ours + theirs < 0.01 {
            0.5
        } else {
            ours / (ours + theirs)
        }
    }
    pub fn sky_over(&self, side: usize, hex: usize) -> f32 {
        self.sky_share(side, self.spot(hex))
    }
    /// The share of a side's fighters that stands guard. The others go with the bombers.
    fn on_guard(&self, side: usize) -> f32 {
        self.air[side][Mission::Cover as usize] as f32 / SHARES as f32
    }
    /// What escorts leave of the harm that enemy fighters do to a side's bombers over a place.
    fn bared(&self, side: usize, at: Spot) -> f32 {
        let bombers = self.over(side, BOMBERS, at).max(0.01);
        let escorts = self.over(side, FIGHTERS, at) * (1.0 - self.on_guard(side));
        1.0 - rules().airwar.guard * (escorts / bombers).min(1.0)
    }
    /// The share of their work that bombers get done over a place: more under their own sky, less where the enemy stands guard.
    fn gain(&self, side: usize, at: Spot) -> f32 {
        let r = &rules().airwar;
        let sky = self.sky_share(side, at);
        let foe = (1.0 - sky) * self.on_guard(1 - side);
        (r.floor + (1.0 - r.floor) * sky) * (1.0 - r.spoil * foe * self.bared(side, at))
    }
    /// The share of the bombers over land that has a target of its own.
    fn tasked(&self, side: usize) -> f32 {
        self.aloft.sides[side].tasks.len() as f32 * rules().airwar.share
    }
    /// What aircraft on a job are worth over a place, counted in wings as `air.rs` does.
    pub fn wings_over(&self, side: usize, job: Mission, at: Spot) -> f32 {
        let Some(sky) = self.sky_row() else {
            return self.wings(side, job);
        };
        let tenths = |j: Mission| self.air[side][j as usize] as f32;
        if job == Mission::Cover {
            return self.over(side, FIGHTERS, at) * self.on_guard(side) / sky.wing[side];
        }
        let work = |kind| self.over(side, kind, at) * self.gain(side, at) / sky.wing[side];
        if job == Mission::Sea {
            return work(SEA);
        }
        let land = SHARES as f32 - tenths(Mission::Sea);
        if land <= 0.0 {
            return 0.0;
        }
        work(BOMBERS) * tenths(job) / land * (1.0 - self.tasked(side)).max(0.0)
    }
    /// The same over a hex. Without airfields every place is as good as another.
    pub fn wings_at(&self, side: usize, job: Mission, hex: usize) -> f32 {
        if self.aloft.on {
            self.wings_over(side, job, self.spot(hex))
        } else {
            self.wings(side, job)
        }
    }
    /// What the bombers sent against one target are worth there.
    pub fn task_wings(&self, side: usize, at: Spot) -> f32 {
        let wing = self.sky_row().map_or(1.0, |s| s.wing[side]);
        self.over(side, BOMBERS, at) * self.gain(side, at) / wing * rules().airwar.share
    }
    /// What they do to it in a stage: the share of a unit, the chance that a column there is hit, the levels of a port, or the share of
    /// the aircraft on a field and of the goods in a town.
    pub fn task_does(&self, side: usize, task: Task) -> f32 {
        let r = &rules().airwar;
        let Some(hex) = self.aimed(side, task) else {
            return 0.0;
        };
        self.task_wings(side, self.spot(hex))
            * match task.aim {
                Aim::Unit => r.harm * self.exposed(task.at),
                Aim::Road => r.hunt,
                Aim::Port => r.port,
                Aim::Field => r.grab,
                Aim::Town => r.burn,
            }
    }
    /// Who has the sky over each hex: 0 where nobody flies, else from 1 to 255 for all of it.
    pub fn sky_layer(&self, side: usize, out: &mut Vec<u8>) {
        out.clear();
        out.extend((0..self.map.grid.len()).map(|hex| {
            let at = self.spot(hex);
            if self.punch(side, at) + self.punch(1 - side, at) < 1.0 {
                0
            } else {
                (self.sky_share(side, at) * 254.0) as u8 + 1
            }
        }));
    }
    /// The water that the ships of a campaign cross, or else the front.
    pub(crate) fn lane(&self) -> Spot {
        match self.sky_row() {
            Some(sky) if sky.lane != [0.0; 2] => crate::map::point(rules(), sky.lane),
            _ => self.aloft.front,
        }
    }

    /// Where a target is, or none when it is gone, taken or lost from sight.
    pub fn aimed(&self, side: usize, task: Task) -> Option<usize> {
        let foe = 1 - side;
        let town = |t: usize| (*self.owner.get(t)? == foe).then(|| self.map.towns[t].hex);
        match task.aim {
            Aim::Unit => {
                let unit = self.units.get(task.at)?;
                let seen = unit.seen.filter(|_| !unit.gone && unit.side == foe);
                seen.map(|s| s.0)
            }
            Aim::Road => {
                let ways = [&self.map.road, &self.map.track, &self.map.rail];
                let way = ways.iter().any(|w| w.get(task.at).is_some_and(|&w| w > 0));
                way.then_some(task.at)
            }
            // The great harbours are too well guarded.
            Aim::Port => town(task.at).filter(|_| {
                let t = &self.map.towns[task.at];
                t.port > 0.0 && t.size < 4
            }),
            Aim::Field => {
                let f = self.aloft.fields.get(task.at)?;
                let built = self.stage() >= rules().airfields[f.row].stage;
                self.field_hex(task.at).filter(|_| f.side == foe && built)
            }
            Aim::Town => town(task.at),
        }
    }
    /// A side names a target, or calls one off: the aim after the last one, with its place in the list. Beyond the list it
    /// calls all of them off.
    pub(crate) fn order_task(&mut self, side: usize, aim: usize, at: usize) -> Result<(), Refusal> {
        if !self.aloft.on || self.aloft.sides[side].full[BOMBERS] <= 0.0 {
            return Err(Refusal::NoWings);
        }
        let Some(&aim) = ALL.get(aim) else {
            let tasks = &mut self.aloft.sides[side].tasks;
            if at < tasks.len() {
                tasks.remove(at);
            } else {
                tasks.clear();
            }
            return Ok(());
        };
        let task = Task {
            aim,
            at,
            chosen: true,
        };
        let hex = self.aimed(side, task).ok_or(Refusal::NoTarget)?;
        if self.over(side, BOMBERS, self.spot(hex)) <= 0.0 {
            return Err(Refusal::TooFar);
        }
        let tasks = &mut self.aloft.sides[side].tasks;
        tasks.retain(|t| (t.aim, t.at) != (aim, at));
        if tasks.iter().filter(|t| t.chosen).count() >= TASKS {
            return Err(Refusal::TooManyTargets);
        }
        if tasks.len() >= TASKS {
            // It takes the place of one that the staff picked.
            let own = tasks.iter().rposition(|t| !t.chosen).unwrap_or(0);
            tasks.remove(own);
        }
        tasks.push(task);
        Ok(())
    }

    /// How many tenths of the fighters stand guard, or of the bombers do another job.
    pub(crate) fn order_share(
        &mut self,
        side: usize,
        job: usize,
        tenths: usize,
    ) -> Result<(), Refusal> {
        let cover = Mission::Cover as usize;
        let others = (0..6).filter(|&j| j != job && j != cover);
        let others: usize = others.map(|j| self.air[side][j]).sum();
        let left = if job == cover {
            SHARES
        } else {
            SHARES.saturating_sub(others)
        };
        if tenths > left {
            return Err(Refusal::NoWings);
        }
        self.air[side][job] = tenths;
        self.auto_air[side] = false;
        Ok(())
    }

    /// Where the armies are closest to each other.
    fn find_front(&mut self) {
        let mut pairs: Vec<(i32, Spot)> = vec![];
        for u in self.units.iter().filter(|u| !u.gone && u.side == 0) {
            let foes = self.units.iter().filter(|o| !o.gone && o.side == 1);
            let near = foes.map(|o| (self.map.grid.distance(u.hex, o.hex), o.hex));
            if let Some((far, hex)) = near.min() {
                let (a, b) = (self.spot(u.hex), self.spot(hex));
                pairs.push((far, ((a.0 + b.0) / 2.0, (a.1 + b.1) / 2.0)));
            }
        }
        let Some(least) = pairs.iter().map(|p| p.0).min() else {
            return;
        };
        pairs.retain(|p| p.0 <= least + 6);
        let n = pairs.len() as f32;
        let (x, z) = pairs
            .iter()
            .fold((0.0, 0.0), |s, p| (s.0 + p.1 .0, s.1 + p.1 .1));
        self.aloft.front = (x / n, z / n);
    }

    /// The air staff of a side: they share out the aircraft, pick targets, and move everybody to the fields that are nearest to
    /// the work and not next to the enemy.
    pub(crate) fn plan_skies(&mut self, side: usize) {
        self.find_front();
        if self.auto_air[side] {
            self.share_out(side);
            self.pick_tasks(side);
        }
        self.settle(side);
    }

    fn share_out(&mut self, side: usize) {
        let foe = 1 - side;
        let front = self.aloft.front;
        // Whoever is weaker keeps the bombers alive, and whoever is stronger keeps the enemy's bombers away.
        let raiders = self.over(foe, BOMBERS, front) / self.over(side, FIGHTERS, front).max(1.0);
        let cover = (3.0 + self.sky_share(side, front) * 3.0 + raiders.min(1.0) * 2.0) as usize;
        let fights = self.battles.len().min(3) as f32;
        let seen = |c: &&crate::supply::Column| c.side == foe && self.sight[side][c.hex];
        let raids = self.columns.iter().filter(seen).count().min(3) as f32;
        let port = self.busy_port(foe);
        let port =
            port.is_some_and(|t| self.over(side, BOMBERS, self.spot(self.map.towns[t].hex)) > 0.0);
        let want = [
            0.0,
            0.6 + fights * 1.4,
            0.5 + raids * 0.5,
            if port { 0.7 } else { 0.0 },
            self.sea_work(foe),
            0.8,
        ];
        self.air[side] = crate::air::apportion(want, SHARES);
        self.air[side][Mission::Cover as usize] = cover.min(SHARES);
    }

    /// Whether a side bombs a unit already.
    pub(crate) fn tasked_with(&self, side: usize, u: usize) -> bool {
        let unit = |t: &Task| t.aim == Aim::Unit && t.at == u;
        self.aloft.sides[side].tasks.iter().any(unit)
    }
    /// Puts targets in the place of those that the staff picked before.
    fn pick_tasks(&mut self, side: usize) {
        let field = self.worst_field(side).filter(|_| self.battles.is_empty());
        let prey = self.prey(side);
        let mut tasks = std::mem::take(&mut self.aloft.sides[side].tasks);
        tasks.retain(|&t| t.chosen);
        let mut add = |aim: Aim, at: Option<usize>| {
            if let Some(at) = at.filter(|_| tasks.len() < TASKS - 1) {
                if !tasks.iter().any(|t| (t.aim, t.at) == (aim, at)) {
                    tasks.push(Task {
                        aim,
                        at,
                        chosen: false,
                    });
                }
            }
        };
        add(Aim::Field, field);
        add(Aim::Unit, prey);
        self.aloft.sides[side].tasks = tasks;
    }
    /// The field of the enemy with most to catch on the ground, where the sky is not all his.
    fn worst_field(&self, side: usize) -> Option<usize> {
        let worth = |i: &usize| {
            let f = &self.aloft.fields[*i];
            let there = f.there.iter().sum::<f32>();
            let sky = self.sky_share(side, f.spot);
            let reach = self.over(side, BOMBERS, f.spot);
            if self.field_hex(*i).is_none() || f.side == side || sky < 0.45 {
                return 0.0;
            }
            there * reach * sky
        };
        (0..self.aloft.fields.len())
            .filter(|i| worth(i) > 0.0)
            .max_by(|a, b| worth(a).total_cmp(&worth(b)).then(b.cmp(a)))
    }
    /// The unit that the staff would bomb.
    fn prey(&self, side: usize) -> Option<usize> {
        self.staff_target(side)
            .filter(|&u| self.over(side, BOMBERS, self.spot(self.units[u].hex)) > 0.0)
    }

    /// Picks the fields for each kind of aircraft. They fly there in the next hours.
    fn settle(&mut self, side: usize) {
        let near = rules().airwar.near;
        let stands: Vec<bool> = (0..self.aloft.fields.len())
            .map(|i| {
                let safe = |hex: usize| {
                    let foe = |u: &crate::unit::Unit| {
                        !u.gone && u.side != side && self.map.grid.distance(u.hex, hex) <= near
                    };
                    !self.units.iter().any(foe)
                };
                self.aloft.fields[i].side == side
                    && self.usable(i)
                    && self.field_hex(i).is_none_or(safe)
            })
            .collect();
        let sea = self.air[side][Mission::Sea as usize] as f32 / SHARES as f32;
        let have = self.aloft.have(side);
        let (front, lane) = (self.aloft.front, self.lane());
        let mut room: Vec<f32> = self
            .aloft
            .fields
            .iter()
            .map(|f| rules().airfields[f.row].room * f.fit)
            .collect();
        let jobs = [
            (FIGHTERS, have[0], front),
            (SEA, have[1] * sea, lane),
            (BOMBERS, have[1] * (1.0 - sea), front),
        ];
        for (kind, mut left, to) in jobs {
            let mut order: Vec<usize> = (0..stands.len()).filter(|&i| stands[i]).collect();
            order.sort_by(|&a, &b| {
                let far = |i: usize| apart(self.aloft.fields[i].spot, to);
                far(a).total_cmp(&far(b)).then(a.cmp(&b))
            });
            for f in self.aloft.fields.iter_mut().filter(|f| f.side == side) {
                f.plan[kind] = 0.0;
            }
            for i in order {
                let n = left.min(room[i]);
                self.aloft.fields[i].plan[kind] = n;
                room[i] -= n;
                left -= n;
            }
        }
    }
    /// Aircraft move towards the fields that the staff picked, `share` of the way.
    pub(crate) fn rebase(&mut self, share: f32) {
        for side in 0..2 {
            let all = [0, 1, 2].map(|kind| self.aloft.count(side, kind));
            let sea = self.air[side][Mission::Sea as usize] as f32 / SHARES as f32;
            // Bombers change between land and sea as the plan does.
            let bombers = all[BOMBERS] + all[SEA];
            let all = [all[FIGHTERS], bombers * (1.0 - sea), bombers * sea];
            for (kind, &n) in all.iter().enumerate() {
                let mine = |f: &&mut Field| f.side == side;
                let mut based = 0.0;
                for f in self.aloft.fields.iter_mut().filter(mine) {
                    f.there[kind] += (f.plan[kind] - f.there[kind]) * share;
                    based += f.there[kind];
                }
                if based > n {
                    for f in self.aloft.fields.iter_mut().filter(mine) {
                        f.there[kind] *= n / based;
                    }
                }
                self.aloft.sides[side].rear[kind] = (n - based).max(0.0);
            }
        }
    }

    /// Everybody is where they should be when a war begins.
    pub(crate) fn open_skies(&mut self) {
        if !self.aloft.on {
            return;
        }
        for i in 0..self.aloft.fields.len() {
            let row = &rules().airfields[self.aloft.fields[i].row];
            if let Some(t) = row.town {
                self.aloft.fields[i].side = self.owner[t];
                self.aloft.fields[i].spot = self.spot(self.map.towns[t].hex);
            }
        }
        // The plans of one side look at where the other has its aircraft.
        for _ in 0..2 {
            for side in 0..2 {
                self.plan_skies(side);
            }
            self.rebase(1.0);
        }
    }

    /// The air war, `secs` further on.
    pub(crate) fn soar(&mut self, secs: f32) {
        let Some(sky) = self.sky_row() else {
            return;
        };
        let r = &rules().airwar;
        let part = secs / rules().time.stage_secs;
        let days = part * self.days();
        // What a side should have changes as the war goes on.
        let now = self.stage() as f32;
        for l in sky.later.iter().filter(|l| l[0] <= now) {
            self.aloft.sides[(l[1] as usize).min(1)].full = [l[2], l[3]];
        }
        self.hand_over();
        self.fly_tasks(part);
        for side in 0..2 {
            // Guns and missiles on the ground, in a campaign that counts them.
            let front = self.aloft.front;
            let hunt = self.wings_over(side, Mission::Cover, front) * rules().bombing.seek * part;
            self.skies.flak[1 - side] *= (1.0 - hunt).max(0.0);
        }
        let lost = [0, 1].map(|side| self.losses(side, days));
        for (side, lost) in lost.into_iter().enumerate() {
            let have = [0, 1, 2].map(|k| self.aloft.count(side, k));
            for kind in 0..3 {
                let gone: f32 = lost.iter().map(|l| l[kind]).sum();
                self.aloft
                    .thin(side, kind, gone / have[kind].max(gone).max(0.01));
            }
            // In fights, to guns, and worn out.
            for (cause, l) in [0, 1, 3].into_iter().zip(&lost) {
                self.aloft.sides[side].lost[cause] += l.iter().sum::<f32>();
            }
            // More come when many are gone.
            let have = self.aloft.have(side);
            for (kind, &had) in have.iter().enumerate() {
                let full = self.aloft.sides[side].full[kind];
                let gap = 1.0 - had / full.max(1.0);
                let new = sky.fresh[side][kind] * days * (r.more[0] + r.more[1] * gap.max(0.0));
                self.aloft.sides[side].rear[kind] += new.min((full - had).max(0.0));
            }
        }
        for f in &mut self.aloft.fields {
            f.wait = (f.wait - secs).max(0.0);
            f.fit = (f.fit + (1.0 - f.fit) * r.mend * days).min(1.0);
        }
        self.rebase((r.shift * days).min(1.0));
    }

    /// Fields that have changed hands. Who is caught there is lost, and the others get away.
    fn hand_over(&mut self) {
        let r = &rules().airwar;
        for i in 0..self.aloft.fields.len() {
            let Some(t) = rules().airfields[self.aloft.fields[i].row].town else {
                continue;
            };
            let (now, before) = (self.owner[t], self.aloft.fields[i].side);
            if now == before {
                continue;
            }
            let wait = r.ready / self.days() * rules().time.stage_secs;
            let f = &mut self.aloft.fields[i];
            let there = f.there;
            (f.side, f.wait, f.fit) = (now, wait, f.fit.min(0.5));
            (f.there, f.plan) = ([0.0; 3], [0.0; 3]);
            let caught = there.iter().sum::<f32>() * r.flee;
            let old = &mut self.aloft.sides[before];
            for (rear, n) in old.rear.iter_mut().zip(there) {
                *rear += n * (1.0 - r.flee);
            }
            old.lost[2] += caught;
            if caught >= 1.0 {
                let hex = self.map.towns[t].hex;
                self.tell(What::FieldLost, 2, hex, caught, before as f32);
            }
        }
    }

    /// What a side loses in so many days: fighters, bombers and sea bombers, in fights, to guns, and to wear.
    fn losses(&self, side: usize, days: f32) -> [[f32; 3]; 3] {
        let (r, foe) = (&rules().airwar, 1 - side);
        let front = self.aloft.front;
        let flak = self.skies.flak[foe];
        let guns = self.sky_row().map_or(1.0, |s| s.fire[side]);
        let fire = r.fire * guns * (1.0 + flak / rules().bombing.half);
        let mut out = [[0.0; 3]; 3];
        let ours = self.over(side, FIGHTERS, front);
        let theirs = self.over(foe, FIGHTERS, front);
        if ours > 0.0 && theirs > 0.0 {
            let met = 2.0 * ours * theirs / (ours + theirs);
            let press = r.press + (1.0 - r.press) * self.on_guard(foe).sqrt();
            out[0][FIGHTERS] = r.clash * met * self.sky_share(foe, front) * press * days;
        }
        // Bombers meet whoever guards the place that they go to.
        let mut go = |kind: usize, at: Spot, share: f32| {
            let there = self.over(side, kind, at) * share;
            if there <= 0.0 {
                return;
            }
            let guard = self.punch(foe, at) * self.on_guard(foe);
            let met = guard / (guard + there);
            out[0][kind] += r.maul * there * met * self.bared(side, at) * days;
            out[1][kind] += fire * there * days;
        };
        go(BOMBERS, front, (1.0 - self.tasked(side)).max(0.0));
        go(SEA, self.lane(), 1.0);
        for &task in &self.aloft.sides[side].tasks {
            if let Some(hex) = self.aimed(side, task) {
                go(BOMBERS, self.spot(hex), r.share);
            }
        }
        // Low over the front, fighters are shot at as well.
        out[1][FIGHTERS] = fire * ours * (1.0 - self.on_guard(side)) * days;
        for (kind, worn) in out[2].iter_mut().enumerate() {
            *worn = r.wear * self.aloft.count(side, kind) * self.up(side) * days;
        }
        out
    }

    /// What the bombers with a target do there.
    fn fly_tasks(&mut self, part: f32) {
        let r = &rules().airwar;
        for side in 0..2 {
            let foe = 1 - side;
            let mut tasks = std::mem::take(&mut self.aloft.sides[side].tasks);
            tasks.retain(|&t| self.aimed(side, t).is_some());
            self.aloft.sides[side].tasks = tasks.clone();
            for task in tasks {
                let Some(hex) = self.aimed(side, task) else {
                    continue;
                };
                let wings = self.task_wings(side, self.spot(hex));
                if wings <= 0.0 {
                    continue;
                }
                match task.aim {
                    Aim::Unit => {
                        // They look for it where it was, and hit it only if it is there.
                        if self.units[task.at].hex == hex {
                            self.blast(task.at, wings * r.harm * self.exposed(task.at) * part);
                        }
                    }
                    Aim::Road => {
                        let far = r.round;
                        let grid = self.map.grid;
                        let near = |h: usize| grid.distance(h, hex) <= far;
                        self.hunt_columns(
                            foe,
                            |_, h| {
                                if near(h) {
                                    wings * r.hunt * part
                                } else {
                                    0.0
                                }
                            },
                        );
                    }
                    Aim::Port => self.hit_port(task.at, foe, wings * r.port * part),
                    Aim::Field => {
                        let f = &mut self.aloft.fields[task.at];
                        let was = f.fit;
                        f.fit = (f.fit - wings * r.crater * part).max(0.2);
                        let share = (wings * r.grab * part).min(0.5);
                        let caught = f.there.iter().sum::<f32>() * share;
                        f.there = f.there.map(|n| n * (1.0 - share));
                        let news = (was * 4.0).ceil() > (f.fit * 4.0).ceil();
                        self.aloft.sides[foe].lost[2] += caught;
                        if news {
                            let row = task.at as f32;
                            self.tell(What::FieldHit, 2, hex, row, foe as f32);
                        }
                    }
                    Aim::Town => {
                        for u in self.units_on(hex, foe) {
                            let harm = wings * r.harm * 0.5 * self.exposed(u) * part;
                            self.blast(u, harm);
                        }
                        let burnt = (wings * r.burn * part).min(1.0);
                        let there =
                            |d: &&mut crate::supply::Dump| !d.gone && d.side == foe && d.hex == hex;
                        for d in self.dumps.iter_mut().filter(there) {
                            d.goods = d.goods.map(|g| g * (1.0 - burnt));
                        }
                    }
                }
            }
        }
    }
}
