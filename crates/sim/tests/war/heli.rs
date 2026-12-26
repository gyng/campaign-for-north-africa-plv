//! Helicopters: goods to where no lorry comes, and men over the hills.
use super::*;
use cna_sim::event::Act;

/// The British ashore at San Carlos on a fine day, with the ships unloading.
fn ashore() -> Game {
    let mut g = quiet("falklands");
    fair(&mut g, 5);
    g
}
/// A unit that is out in the hills, where no lorry comes, with a dump of its own beside it.
fn far_out(g: &mut Game) -> (usize, usize) {
    let u = named(g, "para3");
    let hex = place(g, "douglas");
    put(g, u, hex);
    g.command(CW_FIRST, Command::Found { unit: u }).unwrap();
    (
        u,
        g.dumps
            .iter()
            .rposition(|d| !d.gone && d.hex == hex)
            .unwrap(),
    )
}
/// The side that lands here.
const CW_FIRST: usize = 0;
fn named(g: &Game, key: &str) -> usize {
    let row = rules().units.iter().position(|r| r.key == key).unwrap();
    g.units.iter().position(|u| u.row == row).unwrap()
}

#[test]
fn only_later_wars_have_helicopters() {
    for (i, s) in theatres().flat_map(|t| &t.scenarios).enumerate() {
        if ![
            "falklands",
            "gulf",
            "fulda",
            "korea",
            "vietnam",
            "grenada",
            "afghan",
        ]
        .contains(&s.key.as_str())
        {
            assert_eq!(s.row.helis, [0.0, 0.0], "{}", s.key);
            continue;
        }
        let now = Game::of(1, i, 0);
        // In Korea they come later.
        assert!(now.helis(0) + now.helis(1) > 0.0 || s.key == "korea");
        let book = Game::of(1, i, 1);
        assert_eq!((book.helis(0), book.helis(1)), (0.0, 0.0));
        let more = book.trucks[0] > Game::of(1, i, 0).trucks[0];
        assert_eq!(more, s.row.heli_trucks > 0.0, "trucks instead: {}", s.key);
    }
}

#[test]
fn a_dump_without_a_road_fills_from_the_air_and_not_in_a_storm() {
    let mut g = ashore();
    let (_, d) = far_out(&mut g);
    g.trucks[0] = 0.0;
    let had = g.dumps[d].goods[AMMO];
    let mut storm = g.clone();
    fair(&mut g, 30);
    assert!(g.dumps[d].flown > 0.0);
    assert!(g.dumps[d].goods[AMMO] > had + 1.0);
    for _ in 0..30 {
        storm.sky = Sky::Storm;
        run(&mut storm, 1.0);
    }
    assert!(storm.dumps[d].goods[AMMO] <= had);
}

#[test]
fn helicopters_that_carry_men_bring_no_goods() {
    let mut g = ashore();
    let (_, d) = far_out(&mut g);
    let men = named(&g, "cdo42");
    let from = place(&g, "sancarlos");
    put(&mut g, men, from);
    let to = place(&g, "douglas");
    let to = g.map.grid.around(to).into_iter().flatten();
    let to = to.into_iter().find(|&h| g.can_fly(men, h).is_ok()).unwrap();
    assert!(g.flight(men, to) > 0.0);
    g.command(CW_FIRST, Command::Fly { unit: men, to }).unwrap();
    fair(&mut g, 2);
    assert_eq!(g.dumps[d].flown, 0.0);
    let mut told = vec![];
    for _ in 0..400 {
        told.extend(fair(&mut g, 1));
        if g.units[men].lift.is_none() {
            break;
        }
    }
    assert_eq!(g.units[men].hex, to);
    assert!(told.iter().any(|e| e.what == What::FlownIn));
}

#[test]
fn what_is_too_heavy_or_too_close_stays_on_the_ground() {
    let mut g = ashore();
    let to = place(&g, "douglas");
    let tanks = named(&g, "blues");
    let fly = |unit| Command::Fly { unit, to };
    assert_eq!(g.command(CW_FIRST, fly(tanks)), Err(Refusal::NoLift));
    let men = named(&g, "cdo42");
    let from = place(&g, "sancarlos");
    put(&mut g, men, from);
    assert_eq!(g.can_fly(men, to), Ok(()));
    let foe = named(&g, "ri12");
    put(&mut g, foe, to);
    run(&mut g, 1.0);
    g.known[0][to] = true;
    assert_eq!(g.command(CW_FIRST, fly(men)), Err(Refusal::TooClose));
    g.course.helis[0] = 0.0;
    assert_eq!(g.can_fly(men, to), Err(Refusal::NoHelis));
}

#[test]
fn work_and_enemy_fighters_cost_helicopters() {
    let lost = |wings: [usize; 6]| {
        let mut g = ashore();
        far_out(&mut g);
        g.trucks[0] = 0.0;
        let had = g.helis(0);
        g.air[1] = wings;
        fair(&mut g, 40);
        had - g.helis(0)
    };
    let quiet = lost([0; 6]);
    assert!(quiet > 0.0);
    let roads = cna_sim::Mission::Roads as usize;
    assert!(lost(std::array::from_fn(|i| if i == roads { 8 } else { 0 })) > quiet);
}

#[test]
fn ships_are_lost_only_while_aircraft_come_for_them() {
    let key = |g: &Game, key: &str| {
        let mine = |e: &cna_sim::event::EventRow| e.key == key && e.scenario == g.scenario;
        rules().happenings.iter().position(mine).unwrap()
    };
    let mut g = quiet("falklands");
    let (conveyor, safe) = (key(&g, "conveyor"), key(&g, "conveyor_ashore"));
    assert!(rules().happenings[safe]
        .acts
        .iter()
        .any(|a| matches!(a, Act::Helis(0, n) if *n > 0.0)));
    // No aircraft come from the mainland, not even those that come later.
    for later in ["stage2", "stage5"] {
        let e = key(&g, later);
        g.course.done[e] = true;
    }
    g.course.wings[1] = 0;
    g.air[1] = [0; 6];
    run(&mut g, 7.0 * rules().time.stage_secs);
    assert!(!g.happened(conveyor));
    assert!(g.happened(safe));
}

#[test]
fn some_of_the_wounded_come_back_to_their_unit() {
    let lost = |helis: f32| {
        let mut g = ashore();
        let men = first(&g, 0);
        g.course.helis = [helis, 0.0];
        let full = g.units[men].force[0];
        g.units[men].force[0] = full * 0.5;
        g.dust_off(men, full * 0.5);
        g.units[men].hot = 0.0;
        let away = g.units[men].hospital;
        fair(&mut g, 120);
        (away, g.units[men].hospital, g.course.saved[0])
    };
    assert_eq!(lost(0.0), (0.0, 0.0, 0.0));
    let (away, still, saved) = lost(40.0);
    assert!(away > 0.0 && still < away, "{away} {still}");
    assert_eq!(saved, away);
}
