//! What the Rhine brought: luck that is settled when a war begins, boats that let vehicles over any river, a bridge that may
//! stand or fall, and orders that events give to a computer's units.
use super::*;
use cna_sim::event::Act;

fn row(g: &Game, key: &str) -> usize {
    let mine = |u: &cna_sim::data::UnitRow| u.key == key && u.scenario == g.scenario;
    rules().units.iter().position(mine).unwrap()
}
fn event(g: &Game, key: &str) -> usize {
    let mine = |e: &cna_sim::event::EventRow| e.key == key && e.scenario == g.scenario;
    rules().happenings.iter().position(mine).unwrap()
}
fn town(g: &Game, key: &str) -> usize {
    g.map.town(place(g, key)).unwrap()
}
/// Puts an Allied corps into a town that nobody defends.
fn walk_in(g: &mut Game, key: &str) {
    let (hex, town) = (place(g, key), town(g, key));
    for u in &mut g.units {
        if u.side == 1 && g.map.grid.distance(u.hex, hex) < 4 {
            u.gone = true;
        }
    }
    let row = row(g, "iii");
    let unit = g.units.iter().position(|u| u.row == row).unwrap();
    g.units[unit].hex = hex;
    g.owner[town] = 0;
}

#[test]
fn the_bridge_at_remagen_stands_in_some_wars_and_only_in_early_march() {
    let stage = rules().time.stage_secs;
    let ends = |seed: u32, when: f32| {
        let mut g = Game::of(seed, number("rhine"), 0);
        g.computer = [false, false];
        run(&mut g, 8.5 * stage);
        run(&mut g, (when - 8.5) * stage);
        walk_in(&mut g, "remagen");
        run(&mut g, 2.0);
        let (stands, blown) = (
            g.happened(event(&g, "bridge")),
            g.happened(event(&g, "blow_remagen")),
        );
        assert!(stands != blown, "one of the two at {when}");
        stands
    };
    let early = at_once(1..25, |seed| ends(seed, 9.0));
    let held = early.iter().filter(|&&s| s).count();
    assert!((8..=20).contains(&held), "{held} of 24");
    // The same war has the same luck.
    assert_eq!(ends(5, 9.0), early[4]);
    assert!((1..5).all(|seed| !ends(seed, 14.5)), "too late");
}

#[test]
fn vehicles_need_a_bridge_until_the_boats_are_up() {
    let mut g = quiet("rhine");
    let river = cna_sim::data::TERRAINS
        .iter()
        .position(|t| *t == "river")
        .unwrap();
    assert_eq!(rules().terrain[river].motor, 0.0);
    assert_eq!(g.course.ford(river), None);
    run(&mut g, 16.8 * rules().time.stage_secs);
    assert!(g.happened(event(&g, "boats")));
    assert!(g.course.ford(river).unwrap() > 0.0);
}

#[test]
fn orders_from_an_event_go_from_town_to_town() {
    let mut g = quiet("rhine");
    run(&mut g, 6.0 * rules().time.stage_secs);
    let vii = row(&g, "vii");
    let plan = &rules().happenings[event(&g, "plan_west")];
    let (unit, towns) = plan
        .acts
        .iter()
        .find_map(|a| match a {
            Act::Aim(unit, towns) if *unit == vii => Some((*unit, towns.clone())),
            _ => None,
        })
        .unwrap();
    assert_eq!(towns, ["dueren", "cologne"].map(|key| town(&g, key)));
    assert!(g.course.aims.contains(&(unit, towns)));
}

#[test]
fn an_event_may_wait_for_some_stages_after_another() {
    let mut g = quiet("rhine");
    let stage = rules().time.stage_secs;
    run(&mut g, 8.5 * stage);
    let (bridge, fall) = (event(&g, "bridge"), event(&g, "collapse"));
    g.course.done[bridge] = true;
    g.course.since[bridge] = 8.5;
    walk_in(&mut g, "remagen");
    run(&mut g, 3.0 * stage);
    assert!(!g.happened(fall));
    run(&mut g, 1.2 * stage);
    assert!(g.happened(fall));
}

#[test]
fn words_that_make_no_sense_are_refused() {
    for (key, value) in [
        ("when", r#"["chance ludendorff"]"#),
        ("when", r#"["after bridge soon"]"#),
        ("does", r#"["going lava 3"]"#),
        ("does", r#"["aim vii"]"#),
        ("does", r#"["aim nobody cologne"]"#),
    ] {
        let change = format!("event.rhine.boats.{key}={value}");
        assert!(
            cna_sim::data::load(None, &[change]).is_err(),
            "{key} = {value}"
        );
    }
}

#[test]
fn nobody_starts_out_of_supply() {
    let g = {
        let mut g = quiet("rhine");
        run(&mut g, 0.5 * rules().time.stage_secs);
        g
    };
    let cut: Vec<_> = g
        .units
        .iter()
        .filter(|u| !u.gone && (u.dump.is_none() || !u.fed))
        .map(|u| rules().units[u.row].name.as_str())
        .collect();
    assert!(cut.is_empty(), "{cut:?}");
}
