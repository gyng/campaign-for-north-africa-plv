//! What the war in Afghanistan brought: districts that lean to one side or the other, patience at home, closed frontiers, and fronts that
//! form again in their own hills.
use super::*;
const MEN: usize = 0;
const TANKS: usize = 1;
const GUNS: usize = 2;

const SOVIET: usize = 0;
const THEM: usize = 1;

fn stage() -> f32 {
    rules().time.stage_secs
}
fn district(g: &Game, key: &str) -> usize {
    let row = rules().districts.iter().position(|d| d.key == key).unwrap();
    g.hearts.rows.iter().position(|&r| r == row).unwrap()
}

#[test]
fn a_town_with_troops_in_it_leans_to_whoever_holds_it() {
    let after = |side: usize| {
        let mut g = quiet("afghan");
        let i = district(&g, "helmand");
        let t = g.map.town(place(&g, "lashkargah")).unwrap();
        g.owner[t] = side;
        run(&mut g, stage() * 0.4);
        g.hearts.support[i]
    };
    assert!(after(SOVIET) > after(THEM));
}
#[test]
fn fire_near_houses_only_ever_costs_the_side_that_fires() {
    for side in [SOVIET, THEM] {
        let mut g = quiet("afghan");
        let at = place(&g, "kandahar");
        let foe = if side == SOVIET { "kandahar" } else { "div15" };
        let own = if side == SOVIET { "div15" } else { "kandahar" };
        let i = district(&g, "kandahar");
        let (us, them) = (unit_of(&g, own).unwrap(), unit_of(&g, foe).unwrap());
        let next = g.map.grid.around(at).into_iter().flatten().next().unwrap();
        put(&mut g, us, at);
        put(&mut g, them, next);
        g.units[us].force[GUNS] = 20.0;
        g.units[them].force[GUNS] = 0.0;
        g.units[them].force[TANKS] = 0.0;
        let before = g.hearts.support[i];
        g.command(side, Command::Move { unit: us, to: next })
            .unwrap();
        run(&mut g, stage() * 0.2);
        assert!(g.hearts.harm[side] > g.hearts.harm[1 - side], "{side}");
        let gained = (g.hearts.support[i] - before) * if side == SOVIET { 1.0 } else { -1.0 };
        assert!(gained < 0.0, "{side} gained {gained} by its guns");
    }
}
#[test]
fn moscow_loses_patience_with_time_and_with_its_dead_and_not_with_those_of_kabul() {
    let after = |unit: Option<&str>| {
        let mut g = quiet("afghan");
        run(&mut g, 2.0);
        if let Some(u) = unit.and_then(|k| unit_of(&g, k)) {
            g.units[u].force[MEN] -= 4.0;
        }
        run(&mut g, 2.0);
        g.hearts.patience
    };
    let calm = after(None);
    assert!(calm < 1.0);
    assert!(after(Some("vdv103")) < calm - 0.01);
    assert_eq!(after(Some("div7")), calm);
}
#[test]
fn an_army_that_goes_home_is_not_counted_as_lost() {
    let mut g = quiet("afghan");
    run(&mut g, 2.0);
    let before = g.hearts.lost;
    g.tick = (stage() * 34.0 * 10.0) as u32 - 5;
    run(&mut g, 3.0);
    assert!(unit_of(&g, "mrr191").is_none_or(|u| g.units[u].gone));
    assert!(g.hearts.lost - before < 1.0, "{}", g.hearts.lost);
}
#[test]
fn no_soviet_unit_crosses_into_pakistan_and_no_front_into_the_soviet_union() {
    let g = quiet("afghan");
    for (town, side) in [
        ("peshawar", SOVIET),
        ("miranshah", SOVIET),
        ("termez", THEM),
    ] {
        let hex = place(&g, town);
        assert!(g.barred(hex, side), "{town}");
        assert!(!g.barred(hex, 1 - side), "{town}");
    }
    assert!(!g.barred(place(&g, "khost"), SOVIET));
}
#[test]
fn no_other_campaign_has_any_of_this() {
    for t in theatres().filter(|t| t.key != "afghan") {
        assert!(t.districts.is_empty(), "{}", t.key);
        assert_eq!(t.command.roam, [0; 2], "{}", t.key);
        assert_eq!(t.guerrillas.bite, 0.0, "{}", t.key);
        assert_eq!(t.patience.side, 2, "{}", t.key);
        assert!(t.scenarios.iter().all(|s| s.row.home_again == [false; 2]));
    }
    let g = quiet("vietnam");
    assert!(!g.hearts.on() && (0..g.map.grid.len()).all(|h| !g.barred(h, 0) && !g.barred(h, 1)));
}
