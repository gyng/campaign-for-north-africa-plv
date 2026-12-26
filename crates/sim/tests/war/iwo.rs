//! What Iwo Jima brought: men who go from one strongpoint to the next under the ground, and a price that counts.
use super::*;

const US: usize = 0;
const JAPAN: usize = 1;

fn stage() -> f32 {
    rules().time.stage_secs
}
fn go(g: &mut Game, unit: usize, town: &str) -> Result<(), Refusal> {
    let to = place(g, town);
    g.command(JAPAN, Command::Move { unit, to })
}

#[test]
fn a_battalion_goes_through_the_tunnels_unseen() {
    let mut g = quiet("iwo");
    let (them, us) = (unit_of(&g, "bn2").unwrap(), unit_of(&g, "mar27").unwrap());
    // The Americans stand next door, and see the hill.
    let hill = place(&g, "hillpeter");
    let near = g.map.grid.around(hill).into_iter().flatten();
    let next = near.filter(|&h| g.map.town(h).is_none()).min().unwrap();
    put(&mut g, us, next);
    run(&mut g, 1.0);
    assert!(g.sight[US][hill] && g.units[them].seen.is_some());
    go(&mut g, them, "minami").unwrap();
    let mut seen = 0;
    let mut ticks = 0;
    while g.units[them].hex != place(&g, "minami") || g.units[them].under() {
        run(&mut g, 0.1);
        ticks += 1;
        assert!(ticks < 600, "it never came up");
        if g.units[them].under() && g.units[them].seen.is_some_and(|s| s.1 == g.tick) {
            seen += 1;
        }
    }
    assert_eq!(seen, 0);
    // Slipping away costs no cohesion, though the enemy stood beside it.
    assert_eq!(g.units[them].cohesion, 0.0);
}
#[test]
fn a_tunnel_ends_where_the_enemy_holds_a_town_on_the_way() {
    let mut g = quiet("iwo");
    let them = unit_of(&g, "bn17").unwrap();
    assert!(g.by_tunnel(them, place(&g, "hillc")).is_some());
    let between = g.map.town(place(&g, "hillseven")).unwrap();
    g.owner[between] = US;
    // There is still a way round by Hill 362A, the Meat Grinder and Motoyama.
    assert!(g
        .by_tunnel(them, place(&g, "hillc"))
        .is_some_and(|w| w.len() > 5));
    for town in ["hilleast", "higashi"] {
        let t = g.map.town(place(&g, town)).unwrap();
        g.owner[t] = US;
    }
    assert!(g.by_tunnel(them, place(&g, "hillc")).is_none());
}
#[test]
fn the_passage_to_suribachi_was_never_finished_and_only_men_on_foot_of_one_side_go() {
    let mut g = quiet("iwo");
    let on = |g: &Game, key: &str| unit_of(g, key).unwrap();
    assert!(g
        .by_tunnel(on(&g, "inf312"), place(&g, "chidori"))
        .is_none());
    assert!(g
        .by_tunnel(on(&g, "tanks26"), place(&g, "minami"))
        .is_none());
    // An American in a tunnel town goes over the ground.
    let (hill, minami) = (place(&g, "hillpeter"), place(&g, "minami"));
    for at in [hill, minami] {
        let t = g.map.town(at).unwrap();
        g.owner[t] = US;
    }
    let us = on(&g, "mar27");
    put(&mut g, us, hill);
    assert!(g.by_tunnel(us, minami).is_none());
}
#[test]
fn other_countries_have_no_tunnels() {
    for t in theatres().filter(|t| t.key != "iwo") {
        assert_eq!(t.tunnels.pace, [0.0; 2], "{}", t.key);
        assert!(t.tunnels.lines.is_empty());
    }
}
#[test]
fn the_island_is_not_won_at_any_price() {
    let won = |left: f32| {
        let mut g = quiet("iwo");
        run(&mut g, stage() * 17.9);
        g.owner.fill(US);
        for u in g.units.iter_mut().filter(|u| u.side == US) {
            u.force = u.force.map(|f| f * left);
        }
        run(&mut g, stage() * 0.2);
        g.over.unwrap()
    };
    assert_eq!((won(1.0), won(0.65), won(0.5)), (3, 2, -1));
}
