//! What the dev menu does to a war.
use super::*;
use cna_sim::Cheat;

fn cheat(g: &mut Game, c: Cheat) -> Result<(), Refusal> {
    g.command(AXIS, Command::Cheat(c))
}

#[test]
fn a_unit_is_made_whole_and_put_down_somewhere_else() {
    let mut g = still();
    run(&mut g, 2.0);
    let u = g.units.iter().position(|u| u.side == AXIS).unwrap();
    g.units[u].force[0] *= 0.5;
    g.units[u].cohesion = -20.0;
    cheat(&mut g, Cheat::Refit { unit: Some(u) }).unwrap();
    assert_eq!(g.units[u].force, g.units[u].full);
    assert_eq!(g.units[u].cohesion, 0.0);

    let empty = |h: usize| g.units.iter().all(|u| u.gone || u.hex != h);
    let mut towns = 0..g.map.towns.len();
    let town = towns
        .find(|&t| g.owner[t] == AXIS && empty(g.map.towns[t].hex))
        .unwrap();
    cheat(&mut g, Cheat::Town { town, side: CW }).unwrap();
    assert_eq!(g.owner[town], CW);
    let hex = g.map.towns[town].hex;
    cheat(&mut g, Cheat::Drop { unit: u, hex }).unwrap();
    assert_eq!((g.units[u].hex, g.owner[town]), (hex, AXIS));
    let sea = (0..g.map.grid.len()).find(|&h| !g.map.is_land(h)).unwrap();
    assert!(cheat(&mut g, Cheat::Drop { unit: u, hex: sea }).is_err());
    cheat(&mut g, Cheat::Kill { unit: u }).unwrap();
    assert!(g.units[u].gone);
    assert!(cheat(&mut g, Cheat::Refit { unit: Some(u) }).is_err());
    run(&mut g, 30.0);
}

#[test]
fn a_side_sees_everything_until_it_is_told_not_to() {
    let mut g = still();
    run(&mut g, 1.0);
    let before = g.digest();
    let on = Cheat::Reveal {
        side: AXIS,
        on: true,
    };
    cheat(&mut g, on).unwrap();
    assert!(g.sight[AXIS].iter().all(|&s| s) && !g.sight[CW].iter().all(|&s| s));
    assert_ne!(g.digest(), before);
    run(&mut g, 1.0);
    assert!(g.sight[AXIS].iter().all(|&s| s));
    let off = Cheat::Reveal {
        side: AXIS,
        on: false,
    };
    cheat(&mut g, off).unwrap();
    assert!(!g.sight[AXIS].iter().all(|&s| s));
}

/// Any numbers may come over the line.
#[test]
fn nonsense_does_no_harm_and_the_same_cheats_make_the_same_war() {
    let play = || {
        let mut g = Game::new(5);
        let odd = [i32::MIN, -1, 0, 1, 2, 3, 40, 999, i32::MAX];
        for op in Cheat::FIRST..Cheat::FIRST + 8 {
            for a in odd {
                for b in odd {
                    if let Some(c) = Command::decode(op, a, b) {
                        let _ = g.command(AXIS, c);
                    }
                }
            }
            run(&mut g, 5.0);
        }
        g.digest()
    };
    assert_eq!(play(), play());
    let mut g = still();
    cheat(&mut g, Cheat::End { result: 2 }).unwrap();
    assert_eq!(g.over, Some(2));
    assert_eq!(cheat(&mut g, Cheat::Weather { sky: 1 }), Err(Refusal::Over));
}
