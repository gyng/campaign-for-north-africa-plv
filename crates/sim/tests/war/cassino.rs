//! What Monte Cassino brought: battles with stages of their own length, ruins that an event makes, and bare hills.
use super::*;

#[test]
fn a_battle_can_have_stages_of_its_own_length() {
    let all = ["cassino", "rapido", "avenger", "diadem"].map(|key| {
        let g = Game::of(1, number(key), 0);
        let own = rules().scenarios[g.scenario].row.days;
        assert!(own > 0.0, "{key} has its own");
        assert_eq!(g.days(), own, "{key}");
        own
    });
    assert!(all.iter().any(|&d| d != all[0]), "{all:?}");
    // A campaign that says nothing has the days of its country.
    let g = Game::of(1, number("emu"), 0);
    assert_eq!(g.days(), rules().place.days);
}
#[test]
fn an_event_lays_a_town_in_ruins_and_never_builds_it_up() {
    let mut g = quiet("cassino");
    let town = |g: &Game, key: &str| g.map.town(place(g, key)).unwrap();
    let centre = town(&g, "centre");
    let village = town(&g, "caira");
    let before = g.quarters[village].rubble;
    run(&mut g, 0.3 * rules().time.stage_secs);
    assert!(g.quarters[centre].rubble >= 0.9);
    assert_eq!(g.quarters[village].rubble, before);
}
#[test]
fn a_bare_hill_keeps_its_ground() {
    let g = quiet("cassino");
    let ground = |i: usize| format!("{:?}", g.map.terrain[g.map.towns[i].hex]);
    let towns = rules().towns.iter().enumerate();
    let (bare, built): (Vec<_>, Vec<_>) = towns.partition(|(_, (_, t))| t.bare);
    assert!(bare.iter().filter(|(i, _)| ground(*i) != "Clear").count() > 5);
    for (i, (key, _)) in built {
        assert!(["Clear", "Delta"].contains(&&*ground(i)), "{key}");
    }
}
#[test]
fn heights_cover_the_whole_map() {
    let g = quiet("cassino");
    let rows = &rules().heights.rows;
    let letters: usize = rows.iter().map(|r| r.len()).sum();
    assert_eq!(letters, g.map.grid.len());
}
