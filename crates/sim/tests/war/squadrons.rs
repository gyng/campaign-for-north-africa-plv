//! Sea battles: squadrons that meet, and what depends on who holds the water.
use super::*;
use cna_sim::data::SquadronRow;
use cna_sim::squadron::Task;

/// Luzon, where nobody moves unless told to, with the admirals quiet too.
fn bay() -> Game {
    let mut g = quiet("luzon");
    g.squadrons.iter_mut().for_each(|s| s.own = true);
    g
}
fn ship(g: &Game, key: &str) -> usize {
    let is = |s: &cna_sim::squadron::Squadron| rules().squadrons[s.row].key == key;
    g.squadrons.iter().position(is).unwrap()
}
/// Puts a squadron out at sea on a hex.
fn at_sea(g: &mut Game, i: usize, hex: usize) {
    let s = &mut g.squadrons[i];
    (s.hex, s.goal, s.in_port, s.task) = (hex, hex, false, Task::Cover);
    (s.wait, s.own) = (900.0, true);
    s.way.clear();
}
/// Leaves only these squadrons.
fn ships(g: &mut Game, keep: &[usize]) {
    for (i, s) in g.squadrons.iter_mut().enumerate() {
        s.gone = !keep.contains(&i);
    }
}
fn sail(squadron: usize, task: Task, hex: usize) -> Command {
    Command::Sail {
        squadron,
        task: task as usize,
        hex,
    }
}

#[test]
fn only_a_campaign_that_lists_squadrons_has_them() {
    let with: Vec<(usize, bool)> = at_once(0..campaigns().count(), |i| {
        let g = Game::of(1, i, 0);
        let first = |s: &SquadronRow| s.scenario == g.scenario && s.stage == 0;
        let listed = rules().squadrons.iter().any(first);
        (i, g.squadrons.is_empty() != listed)
    });
    assert!(with.iter().all(|w| w.1), "{with:?}");
    let book = Game::of(1, number("luzon"), 1);
    assert!(book.squadrons.is_empty(), "the board game has none");
}

#[test]
fn squadrons_fight_and_the_weaker_breaks_off() {
    let mut g = bay();
    let (big, small) = (ship(&g, "cover"), ship(&g, "patrol"));
    ships(&mut g, &[big, small]);
    let water = g.map.water("@119.7,15.6");
    at_sea(&mut g, big, water);
    at_sea(&mut g, small, water);
    let news = run(&mut g, 60.0);
    assert!(news.iter().any(|e| e.what == What::SeaFight));
    let s = &g.squadrons[small];
    assert!(s.gone || s.task == Task::Home);
    let full = |i: usize| rules().squadrons[g.squadrons[i].row].hull;
    assert!(g.squadrons[big].hull > full(big) * 0.5);
    assert!(g.squadrons[big].hull < full(big));
}

#[test]
fn whoever_holds_the_water_decides_what_passes() {
    let mut g = bay();
    let (ours, theirs) = (ship(&g, "cover"), ship(&g, "submarines"));
    let beach = g.map.water("agoo");
    ships(&mut g, &[]);
    assert_eq!(g.water(0, beach), 1.0);
    ships(&mut g, &[ours, theirs]);
    g.air = Default::default();
    at_sea(&mut g, theirs, beach);
    assert_eq!(g.water(0, beach), 0.0, "nobody is there to guard them");
    at_sea(&mut g, ours, beach);
    let share = g.water(0, beach);
    assert!(share > 0.6 && share < 1.0, "{share}");
    assert_eq!(g.water(1, g.map.water("atimonan")), 1.0, "too far away");
}

#[test]
fn warships_sink_troops_at_sea() {
    let lost = |guarded: bool| {
        let mut g = bay();
        let u = unit_of(&g, "inf47").unwrap();
        let fort = unit_of(&g, "harbour").unwrap();
        only(&mut g, &[u, fort]);
        let foe = ship(&g, "submarines");
        ships(&mut g, &[foe]);
        g.air = Default::default();
        g.auto_air = [false, false];
        // From Bataan to the tail of Corregidor, at the end of the war.
        let port = place(&g, "mariveles");
        g.owner[g.map.town(port).unwrap()] = 0;
        g.tick = 41 * 600 + 1;
        put(&mut g, u, port);
        if guarded {
            let water = g.map.water("corregidor");
            at_sea(&mut g, foe, water);
        }
        let men = g.units[u].points();
        let to = g.map.place("@120.6,14.386");
        g.command(0, Command::Move { unit: u, to }).unwrap();
        for _ in 0..3000 {
            g.step();
            if g.map.grid.distance(g.units[u].hex, to) == 0 {
                break;
            }
        }
        assert_eq!(g.units[u].hex, to);
        men - g.units[u].points()
    };
    assert_eq!(lost(false), 0.0);
    assert!(lost(true) > 0.5);
}

#[test]
fn a_squadron_shells_the_coast_and_forts_shoot_back() {
    let mut g = bay();
    let i = ship(&g, "lingayen");
    ships(&mut g, &[i]);
    // No bombers.
    (g.air, g.auto_air) = (Default::default(), [false, false]);
    let camp = place(&g, "damortis");
    let water = g.map.water("agoo");
    at_sea(&mut g, i, water);
    let on_it = g.units.iter().position(|u| u.hex == camp).unwrap();
    let men = g.units[on_it].points();
    g.command(0, sail(i, Task::Shell, camp)).unwrap();
    assert!(g.squadrons[i].own);
    run(&mut g, 60.0);
    assert!(g.units[on_it].points() < men);
    let full = rules().squadrons[g.squadrons[i].row].hull;
    assert_eq!(g.squadrons[i].hull, full);
    // Off Corregidor its guns are answered.
    let mouth = g.map.water("corregidor");
    at_sea(&mut g, i, mouth);
    run(&mut g, 30.0);
    assert!(g.squadrons[i].hull < full);
}

#[test]
fn orders_to_squadrons_are_checked() {
    let mut g = bay();
    let (ours, theirs) = (ship(&g, "cover"), ship(&g, "boats"));
    let sea = g.map.water("agoo");
    let inland = place(&g, "cabanatuan");
    assert_eq!(
        g.command(0, sail(theirs, Task::Cover, sea)),
        Err(Refusal::NotYours)
    );
    assert_eq!(
        g.command(0, sail(ours, Task::Cover, inland)),
        Err(Refusal::NoSea)
    );
    assert_eq!(
        g.command(0, sail(ours, Task::Shell, sea)),
        Err(Refusal::NoSea)
    );
    assert_eq!(
        g.command(0, sail(ours, Task::Cover, usize::MAX)),
        Err(Refusal::NoSea)
    );
    g.command(0, sail(ours, Task::Cover, sea)).unwrap();
    assert!(!g.squadrons[ours].in_port);
    run(&mut g, 60.0);
    assert_eq!(g.squadrons[ours].hex, sea);
    g.command(0, sail(ours, Task::Home, 0)).unwrap();
    run(&mut g, 60.0);
    assert!(g.squadrons[ours].in_port);
    assert_eq!(
        g.command(0, sail(ours, Task::Hunt, 0)),
        Err(Refusal::InPort)
    );
    // The admiral takes them all back.
    g.command(0, sail(usize::MAX >> 2, Task::Home, 0)).unwrap();
    assert!(g.squadrons.iter().filter(|s| s.side == 0).all(|s| !s.own));
}

#[test]
fn the_digest_knows_where_the_ships_are() {
    let (mut a, mut b) = (bay(), bay());
    assert_eq!(a.digest(), b.digest());
    let i = ship(&a, "patrol");
    b.squadrons[i].hull -= 1.0;
    assert_ne!(a.digest(), b.digest());
    let home = a.squadrons[i].hex;
    a.squadrons[i].own = false;
    at_sea(&mut a, i, home);
    assert_ne!(a.digest(), bay().digest());
}

#[test]
fn ships_whose_port_has_fallen_go_to_another() {
    let mut g = bay();
    let i = ship(&g, "submarines");
    let was = g.squadrons[i].hex;
    let manila = g.map.town(place(&g, "manila")).unwrap();
    g.owner[manila] = 0;
    run(&mut g, 60.0);
    assert!(!g.squadrons[i].gone);
    assert_ne!(g.squadrons[i].hex, was);
}
