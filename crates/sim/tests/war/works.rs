//! What engineers build, and wells.
use super::*;

/// A division with engineers, alone on open ground beside a full dump.
fn diggers() -> (Game, usize) {
    let mut g = still();
    let u = (0..g.units.len())
        .find(|&u| g.units[u].side == AXIS && g.units[u].engineers() && g.units[u].wheels())
        .unwrap();
    only(&mut g, &[u]);
    g.sky = Sky::Normal;
    let hex = place(&g, "msus") + 3;
    put(&mut g, u, hex);
    // It pays for its work itself.
    (g.units[u].stock, g.units[u].dump) = ([200.0; 4], None);
    (g, u)
}

#[test]
fn engineers_lay_mines_only_while_they_stay_put() {
    let (mut g, u) = diggers();
    let hex = g.units[u].hex;
    g.command(AXIS, work(u, Work::Mines)).unwrap();
    let to = place(&g, "msus");
    g.command(AXIS, Command::Move { unit: u, to }).unwrap();
    run(&mut g, 2.0);
    assert!(g.units[u].work.is_none(), "it works on while it marches");
    let (mut g, u) = diggers();
    let stores = g.units[u].stock[STORES];
    g.command(AXIS, work(u, Work::Mines)).unwrap();
    assert!(g.units[u].stock[STORES] < stores);
    for _ in 0..80 {
        g.sky = Sky::Normal;
        run(&mut g, 1.0);
    }
    assert!(g.field(hex).is_some_and(|f| f.side == AXIS && !f.dummy));
    assert_eq!(
        g.command(AXIS, work(u, Work::Mines)),
        Err(Refusal::NothingToDo)
    );
}

#[test]
fn nobody_sees_a_minefield_before_somebody_runs_into_it() {
    let (mut g, u) = diggers();
    let (from, to) = (g.units[u].hex, g.units[u].hex + 1);
    for dummy in [false, true] {
        put(&mut g, u, from);
        g.fields = vec![cna_sim::works::Field {
            hex: to,
            side: CW,
            dummy,
            found: false,
        }];
        assert!(!g.field(to).unwrap().found);
        g.command(AXIS, Command::Move { unit: u, to }).unwrap();
        run(&mut g, 60.0);
        assert_eq!(g.units[u].hex, to);
        // A false field is gone, and a real one is on the map from now on.
        assert_eq!(
            g.fields.first().map(|f| f.found),
            if dummy { None } else { Some(true) }
        );
    }
}

#[test]
fn a_well_runs_dry_and_a_poisoned_one_gives_nothing() {
    let (mut g, u) = diggers();
    let hex = place(&g, "msus");
    let t = g.map.town(hex).unwrap();
    put(&mut g, u, hex);
    let full = g.wells[t];
    g.units[u].stock[WATER] = 0.0;
    fair(&mut g, 10);
    assert!(g.wells[t] < full && g.units[u].stock[WATER] > 0.0);
    g.command(AXIS, work(u, Work::Poison)).unwrap();
    fair(&mut g, 15);
    assert!(g.poisoned[t]);
    g.command(AXIS, work(u, Work::Sweeten)).unwrap();
    fair(&mut g, 70);
    assert!(!g.poisoned[t]);
}

#[test]
fn a_battlegroup_does_not_copy_the_work_of_its_division() {
    let mut g = still();
    let groups = |g: &Game, u: usize| (0..4).filter(|&k| g.split(u, k).is_ok()).count();
    let unit = (0..g.units.len())
        .find(|&u| g.units[u].side == CW && groups(&g, u) > 1 && g.can_work(u, Work::Fort).is_ok())
        .unwrap();
    g.command(CW, work(unit, Work::Fort)).unwrap();
    for group in 0..4 {
        let _ = g.command(CW, Command::Detach { unit, group });
    }
    let busy = g.units.iter().filter(|u| !u.gone && u.work.is_some());
    assert_eq!(busy.count(), 1);
}
