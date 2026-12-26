//! Guerrillas: bands that grow where nobody watches them, and what they do then.
use super::*;

/// Luzon in the hand of Japan, with one band of full strength and nobody near it.
fn hills() -> Game {
    let mut g = quiet("luzon");
    let last = g.map.town(place(&g, "corregidor"));
    for (t, owner) in g.owner.iter_mut().enumerate() {
        *owner = (Some(t) == last) as usize;
    }
    let hex = place(&g, "stotsenburg");
    let near = rules().guerrillas.near + 2;
    for u in &mut g.units {
        u.gone = g.map.grid.distance(u.hex, hex) <= near;
    }
    let row = rules().bands.iter().position(|b| b.key == "thorp").unwrap();
    g.bands.push(cna_sim::guerrilla::Band {
        row,
        hex,
        strength: 1.0,
        cut: None,
    });
    g
}
/// Puts a regiment of Japan on a hex.
fn garrison(g: &mut Game, hex: usize) -> usize {
    let is = |u: &cna_sim::Unit| !u.gone && u.side == 0 && u.points() > rules().guerrillas.calm;
    let u = g.units.iter().position(is).unwrap();
    g.units[u].hex = hex;
    u
}

#[test]
fn only_a_campaign_that_lists_bands_has_them() {
    for i in 0..campaigns().count() {
        let mut g = Game::of(1, i, 0);
        let listed = rules().bands.iter().any(|b| b.scenario == g.scenario);
        assert_eq!(
            listed,
            [
                number("luzon"),
                number("wuhan"),
                number("crete"),
                number("afghan")
            ]
            .contains(&i)
        );
        run(&mut g, 1.0);
        // Round Herat they were there before the first day of that war.
        assert!(g.bands.iter().all(|b| rules().bands[b.row].stage == 0));
    }
}

#[test]
fn they_come_on_their_day_and_not_by_the_book() {
    for (ruleset, some) in [(0, true), (1, false)] {
        let mut g = Game::of(1, number("luzon"), ruleset);
        let day = rules().bands.iter().map(|b| b.stage).min().unwrap();
        run(&mut g, (day as f32 + 0.5) * rules().time.stage_secs);
        assert_eq!(!g.bands.is_empty(), some);
    }
}

#[test]
fn a_garrison_keeps_them_down() {
    let mut g = hills();
    g.bands[0].strength = 0.2;
    let mut held = g.clone();
    let hex = held.bands[0].hex;
    garrison(&mut held, hex);
    run(&mut g, 30.0);
    run(&mut held, 30.0);
    assert!(g.bands[0].strength > 0.2);
    assert!(held.bands[0].strength < 0.2);
}

#[test]
fn a_cut_road_shuts_out_trucks_until_it_is_mended() {
    let mut g = hills();
    let mut seen = 0;
    for _ in 0..40 {
        g.bands[0].strength = 1.0;
        let news = run(&mut g, 10.0);
        seen += news.iter().filter(|e| e.what == What::Cut).count();
        if let Some((hex, left)) = g.bands[0].cut {
            assert!(g.map.road[hex] | g.map.rail[hex] != 0);
            assert!(left > 0.0);
            assert!(g.cut_off(hex, 0), "closed to Japan");
            assert!(!g.cut_off(hex, 1), "and not to the other side");
            // A unit that marches there mends it.
            garrison(&mut g, hex);
            run(&mut g, 1.5);
            assert!(!g.cut_off(hex, 0));
            return;
        }
    }
    panic!("{seen} cuts, and none was left");
}

#[test]
fn they_rob_a_dump_and_tell_what_they_see() {
    let mut g = hills();
    let hex = g.bands[0].hex;
    let d = (0..g.dumps.len()).find(|&d| g.dumps[d].side == 1).unwrap();
    g.dumps.swap(0, d);
    let dump = &mut g.dumps[0];
    (dump.hex, dump.side, dump.town) = (hex, 0, None);
    dump.goods = [500.0; 4];
    let robbed = (0..60).any(|_| {
        g.bands[0].strength = 1.0;
        let news = run(&mut g, 10.0);
        news.iter().any(|e| e.what == What::Robbed)
    });
    assert!(robbed);
    assert!(g.sight[1][hex], "the Americans hear of what goes on there");
}

#[test]
fn the_digest_knows_the_bands() {
    let (a, mut b) = (hills(), hills());
    assert_eq!(a.digest(), b.digest());
    b.bands[0].cut = Some((b.bands[0].hex, 5.0));
    assert_ne!(a.digest(), b.digest());
}
