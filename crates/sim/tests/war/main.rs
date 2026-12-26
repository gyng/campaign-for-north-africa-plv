//! The rules, tested on real maps. One program for all of them, because cargo runs programs one after another and the
//! tests of one program at once.
mod afghan;
mod bombing;
mod campaigns;
mod cassino;
mod cheat;
mod crete;
mod events;
mod fight;
mod general;
mod grenada;
mod grit;
mod guerrillas;
mod handicap;
mod heli;
mod iwo;
mod march;
mod rhine;
mod skies;
mod sky_and_sea;
mod squadrons;
mod streets;
mod supply;
mod view;
mod wild;
mod works;

use cna_sim::data::{rules, theatres, Arm, AMMO, FUEL, STORES, WATER};
use cna_sim::works::Work;
use cna_sim::{Base, Command, Game, Pace, Refusal, Sky, Stance, State, What};

const AXIS: usize = 0;

const CW: usize = 1;

/// A war where nobody moves unless told to.
fn still() -> Game {
    let mut g = Game::new(1);
    g.computer = [false, false];
    g
}

fn run(g: &mut Game, secs: f32) -> Vec<cna_sim::Event> {
    let mut all = vec![];
    for _ in 0..(secs * 10.0) as u32 {
        g.step();
        all.extend(g.events.iter().copied());
    }
    all
}

fn place(g: &Game, town: &str) -> usize {
    g.map.place(town)
}

/// Does the same for many at once, each on a thread of its own.
fn at_once<T: Send, R: Send>(
    all: impl IntoIterator<Item = T>,
    f: impl Fn(T) -> R + Sync,
) -> Vec<R> {
    std::thread::scope(|s| {
        let f = &f;
        let hands: Vec<_> = all.into_iter().map(|x| s.spawn(move || f(x))).collect();
        hands.into_iter().map(|h| h.join().unwrap()).collect()
    })
}

/// Puts a unit somewhere, fresh and full.
fn put(g: &mut Game, unit: usize, hex: usize) {
    let u = &mut g.units[unit];
    u.halt();
    (u.hex, u.from, u.effort, u.cohesion, u.stock) = (hex, hex, 0.0, 0.0, u.carries());
}

/// Sends everyone else off the map, so a scene has only these units in it.
fn only(g: &mut Game, keep: &[usize]) {
    for (i, u) in g.units.iter_mut().enumerate() {
        // Tobruk always has its garrison: a side with nobody left has lost.
        u.gone = !keep.contains(&i) && i != 9;
    }
}

/// Its place among the campaigns of all theatres.
fn number(key: &str) -> usize {
    let mut all = theatres().flat_map(|t| &t.scenarios);
    all.position(|s| s.key == key).unwrap()
}
fn garden() -> usize {
    number("garden")
}

/// A campaign of any theatre by its key, where nobody moves unless told to.
fn quiet(key: &str) -> Game {
    let mut g = Game::of(1, number(key), 0);
    g.computer = [false, false];
    g
}

fn work(unit: usize, work: Work) -> Command {
    Command::Work {
        unit,
        work: Some(work),
    }
}

/// Runs on under a clear sky.
fn fair(g: &mut Game, secs: u32) -> Vec<cna_sim::Event> {
    let mut all = vec![];
    for _ in 0..secs {
        g.sky = Sky::Normal;
        all.extend(run(g, 1.0));
    }
    all
}

fn first(g: &Game, side: usize) -> usize {
    g.units
        .iter()
        .position(|u| u.side == side && u.size >= 2.0)
        .unwrap()
}

fn watched(scene: usize) -> Game {
    let mut g = Game::of(3, scene, 0);
    g.computer = [true, true];
    g
}

/// Every finished campaign of every theatre: its number, and what the data says of it.
fn campaigns() -> impl Iterator<Item = (usize, &'static cna_sim::data::Scenario)> {
    let all = theatres().flat_map(|t| &t.scenarios).enumerate();
    all.filter(|(_, s)| s.row.kind != "draft")
}

fn scene(key: &str) -> usize {
    let all = &rules().scenarios;
    all.iter().position(|s| s.key == key).unwrap()
}

/// The whole desert war, where nobody moves unless told to, run on to a stage.
fn desert(stage: u32) -> Game {
    let mut g = quiet("full");
    while g.stage() < stage && g.over.is_none() {
        g.step();
    }
    g
}

fn unit_of(g: &Game, key: &str) -> Option<usize> {
    let is = |u: &cna_sim::Unit| !u.gone && u.group == 0 && rules().units[u.row].key == key;
    g.units.iter().position(is)
}
