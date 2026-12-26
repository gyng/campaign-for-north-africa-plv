//! What Crete brought: parachutists who are scattered and shot at, aircraft that land on a captured airfield, and an army that
//! ships take away.
use super::*;

/// The row of a unit of Crete.
fn row(key: &str) -> usize {
    rules().units.iter().position(|u| u.key == key).unwrap()
}
fn there(g: &Game, key: &str) -> Option<usize> {
    let row = row(key);
    g.units.iter().position(|u| u.row == row && !u.gone)
}
fn town(g: &Game, key: &str) -> usize {
    g.map.town(place(g, key)).unwrap()
}

#[test]
fn parachutists_are_scattered_and_lose_men_over_the_enemy() {
    let g = quiet("crete");
    // The third battalion came down among the New Zealanders, the fourth beyond the river.
    let left = |key: &str| {
        let u = &g.units[there(&g, key).unwrap()];
        u.points() / rules().units[u.row].force.iter().sum::<f32>()
    };
    assert!(left("sturm3") < 0.9, "{}", left("sturm3"));
    assert!(left("sturm4") > left("sturm3"));
    // Most of their ammunition is still in the containers.
    let u = &g.units[there(&g, "sturm4").unwrap()];
    assert!(u.effort > 0.0);
    // Where they come down is another place in another war.
    let spot = |seed: u32| {
        let g = Game::of(seed, number("crete"), 0);
        g.units[there(&g, "sturm4").unwrap()].hex
    };
    assert!((1..9).any(|seed| spot(seed) != spot(1)));
}
#[test]
fn aircraft_land_only_on_an_airfield_of_their_side() {
    let mut g = quiet("crete");
    let stage = rules().time.stage_secs;
    run(&mut g, 5.0 * stage);
    assert_eq!(there(&g, "gjr100ii"), None);
    let field = town(&g, "field");
    // The defenders are gone, and the airfield changes hands.
    let hex = g.map.towns[field].hex;
    for u in &mut g.units {
        if u.side == 1 && g.map.grid.distance(u.hex, hex) < 6 {
            u.gone = true;
        }
    }
    g.owner[field] = 0;
    run(&mut g, 4.0 * stage);
    let came = there(&g, "gjr100ii").expect("it landed");
    assert!(g.map.grid.distance(g.units[came].hex, hex) <= 1);
}
#[test]
fn ships_take_men_away_only_when_an_event_says_so() {
    let mut g = quiet("crete");
    let hex = place(&g, "sfakia");
    let u = there(&g, "nz20").unwrap();
    g.units[u].hex = hex;
    let men = g.units[u].force[0];
    let stage = rules().time.stage_secs;
    run(&mut g, 2.0 * stage);
    assert_eq!(g.away(), [0.0; 2]);
    assert_eq!(g.units[u].force[0], men);
    // The order comes when Maleme is lost on 27 May, and the first ships on the night after the next.
    let maleme = town(&g, "maleme");
    g.owner[maleme] = 0;
    for t in ["hill107", "maleme"] {
        let at = place(&g, t);
        for u in &mut g.units {
            if u.side == 1 && g.map.grid.distance(u.hex, at) < 4 {
                u.gone = true;
            }
        }
    }
    run(&mut g, 15.7 * stage);
    assert!(g.away()[1] > 0.0, "nobody went");
    assert!(g.units[u].force[0] < men);
}
#[test]
fn a_condition_can_be_turned_round() {
    let g = quiet("crete");
    let s = &rules().scenarios[g.scenario];
    assert!(s.row.results[0].iter().any(|r| r.starts_with("not away")));
    // Nobody has gone, so the Germans lack only the places.
    assert!(g.standing() < 0);
}
