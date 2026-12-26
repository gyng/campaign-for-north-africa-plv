import { type Tongue, digits, parts } from "./names.ts";

const SPANISH: Tongue = {
  lang: "es",
  write: digits,
  group: parts("blindados", "infantería", "artillería", "exploración"),
  books: {
    argentine: {
      whole: {
        "B Company, 7th Regiment": "Compañía B, Regimiento de Infantería 7",
        "C Company, 4th Regiment": "Compañía C, Regimiento de Infantería 4",
        "C Company, 25th Regiment": "Compañía C, Regimiento de Infantería 25",
        "Combat Team Solari": "Equipo de Combate “Solari”",
        "Combat Team Güemes": "Equipo de Combate “Güemes”",
        "601 Commando Company": "Compañía de Comandos 601",
        "602 Commando Company": "Compañía de Comandos 602",
        "Dummy tanks": "Tanques simulados",
      },
      kinds: {
        Regiment: "Regimiento de Infantería #",
        "Marine Battalion": "Batallón de Infantería de Marina #",
        "Artillery Group": "Grupo de Artillería #",
        "Airborne Artillery Group": "Grupo de Artillería Aerotransportado #",
        "Armoured Cavalry Squadron": "Escuadrón de Exploración de Caballería Blindado #",
      },
    },
    cuban: {
      whole: {
        "Cuban workers at the airfield": "Obreros cubanos en el aeropuerto",
        "Cuban workers at the camp": "Obreros cubanos en el campamento",
        "Cuban workers at Frequente": "Obreros cubanos en Frequente",
        "Cuban military advisers": "Asesores militares cubanos",
        "Dummy tanks": "Tanques simulados",
      },
    },
  },
};
export default SPANISH;
