//! A handicap in favour of one side.
use super::*;

/// Wins of the first side in a few wars, with this handicap.
fn wins(help: usize) -> usize {
    let won = |seed: &u32| {
        let mut g = Game::of(*seed, number("island"), 0);
        g.computer = [true, true];
        g.help = help;
        while g.over.is_none() {
            g.step();
        }
        g.over > Some(0)
    };
    (1..=16).filter(won).count()
}

#[test]
fn a_handicap_helps_the_side_that_has_it() {
    let (first, second) = (wins(1), wins(2));
    assert!(first > second, "{first} and {second}");
}

#[test]
fn a_handicap_is_part_of_the_war() {
    let digest = |help| {
        let mut g = Game::of(3, number("island"), 0);
        g.help = help;
        g.digest()
    };
    assert_eq!(digest(0), Game::of(3, number("island"), 0).digest());
    assert_ne!(digest(1), digest(0));
    assert_ne!(digest(1), digest(2));
}
