import type { ReactNode } from "react";
import { BOARD_GAME, GAMES, HISTORY, REPO } from "../data/links.ts";

export function Out({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a className="link" href={to} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export function About() {
  return (
    <div className="about">
      <p>
        In 1979 SPI published The Campaign for North Africa, a board game by Richard Berg. The box spoke of
        some 1,500 hours for ten people. One rule gives Italian units extra water to boil their pasta.
      </p>
      <p>
        This game keeps what that one was about, which is supply, and gives the paperwork to your staff. Fuel,
        water and trucks decide how far you get. A war takes under an hour.
      </p>
      <p>
        Between 1940 and 1943 armies chased each other along one coast road, 2,000 km from Tripoli to
        Alexandria. The further one side advanced, the longer its trucks had to drive, and the weaker it was
        when it arrived. The game leaves out much of that war, above all the people who lived there.
      </p>
      <p>
        The other campaigns are real wars too, but for the few that say otherwise, and most of the dead in
        many of them were civilians. The game shows armies and supplies and takes no side. Flags only tell who
        fought. The calendar and the papers also tell of crimes in these wars, with links.
      </p>
      <h3>Links</h3>
      <ul>
        <li>
          <Out to={REPO}>Source and guide</Out>
        </li>
        <li>
          <Out to={BOARD_GAME}>The board game</Out>
        </li>
        <li>
          <Out to={HISTORY}>The desert war</Out>
        </li>
        <li>
          <Out to={GAMES}>More games</Out>
        </li>
      </ul>
      <p className="dim">
        Free, with no accounts, adverts or tracking. Not connected to SPI or its successors.
      </p>
    </div>
  );
}
