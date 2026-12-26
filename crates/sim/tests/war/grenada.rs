//! What Grenada brought: students in three places, a deadline for each goal, and harm that counts against whoever does it.
use super::*;

fn event(g: &Game, key: &str) -> usize {
    let mine = |e: &cna_sim::event::EventRow| e.key == key && e.scenario == g.scenario;
    rules().happenings.iter().position(mine).unwrap()
}
fn stages(g: &mut Game, n: f64) {
    run(g, n as f32 * rules().time.stage_secs);
}
/// These towns are the first side's from now on.
fn hold(g: &mut Game, towns: &[&str]) {
    for key in towns {
        let town = g.map.town(place(g, key)).unwrap();
        g.owner[town] = AXIS;
    }
}

#[test]
fn the_students_are_reached_only_when_all_three_places_are() {
    let mut g = quiet("grenada");
    let all = event(&g, "students");
    hold(&mut g, &["trueblue", "grandanse"]);
    stages(&mut g, 0.05);
    assert!(g.happened(event(&g, "trueblue")) && g.happened(event(&g, "grandanse")));
    assert!(!g.happened(all));
    hold(&mut g, &["lanceauxepines"]);
    stages(&mut g, 0.05);
    assert!(g.happened(all));
}
#[test]
fn help_that_comes_too_late_is_late() {
    let mut g = quiet("grenada");
    stages(&mut g, 14.2);
    assert!(g.happened(event(&g, "late")) && g.happened(event(&g, "scoonlate")));
    assert!(!g.happened(event(&g, "students")) && !g.happened(event(&g, "scoon")));
}
