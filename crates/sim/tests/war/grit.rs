//! What units learn in fights, and what they and their commanders are known for.
use super::*;

fn unit(g: &Game, key: &str) -> usize {
    let is = |u: &cna_sim::Unit| rules().units[u.row].key == key;
    g.units.iter().position(is).unwrap()
}

#[test]
fn units_learn_in_fights_up_to_a_point_and_not_by_the_book() {
    for ruleset in [0, 1] {
        let mut g = Game::of(3, number("island"), ruleset);
        g.computer = [true, true];
        while g.over.is_none() {
            g.step();
        }
        let most = rules().grit.most;
        assert!(g.units.iter().all(|u| (0.0..=most).contains(&u.learned)));
        let some = g.units.iter().any(|u| u.learned > 0.1);
        assert_eq!(some, ruleset == 0);
    }
}
#[test]
fn a_lesson_is_worth_less_the_more_was_learned() {
    let mut g = Game::of(1, number("island"), 0);
    let u = &mut g.units[0];
    u.learn(0.5);
    let first = u.learned;
    u.learn(0.5);
    assert!(u.learned - first < first);
    let before = u.spirit(false);
    u.learned = 0.0;
    assert!(u.spirit(false) <= before);
}
#[test]
fn traits_count_only_where_they_are_meant_to() {
    let g = Game::of(1, number("island"), 0);
    let ground = |name: &str| {
        let all = &cna_sim::data::TERRAINS;
        all.iter().position(|t| *t == name).unwrap()
    };
    let brigade = &g.units[unit(&g, "ind12")];
    let craft = |name: &str, attacks: bool| brigade.craft(ground(name), false, attacks);
    assert_eq!(craft("jungle", true) - craft("clear", true), 1.0);
    // Its commander is known for something too.
    let chief = &rules().scenarios[brigade.scenario()].leads[1];
    let hold: f32 = chief.iter().map(|&t| rules().traits[t].1.hold).sum();
    assert_eq!(craft("clear", false), hold);
    let g = Game::of(1, number("island"), 1);
    assert_eq!(
        g.units[unit(&g, "ind12")].craft(ground("jungle"), true, false),
        0.0
    );
}
#[test]
fn a_campaign_recommends_rules_that_exist() {
    let all = theatres().flat_map(|t| t.scenarios.iter().map(move |s| (t, s)));
    for (t, s) in all {
        let original = ["race", "compass", "crusader", "alamein", "full"].contains(&&*s.key);
        assert_eq!(
            t.rulesets[s.rules].name == "By the book",
            original,
            "{}",
            s.key
        );
    }
}
