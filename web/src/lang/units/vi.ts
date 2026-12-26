import { type Tongue, digits, parts } from "./names.ts";

const VIETNAMESE: Tongue = {
  lang: "vi",
  write: digits,
  group: parts("xe tăng", "bộ binh", "pháo binh", "trinh sát"),
  books: {
    northvietnamese: {
      whole: {
        "324B Division": "Sư đoàn 324B",
        "320B Division": "Sư đoàn 320B",
        "Regiments of the B-5 Front": "Các trung đoàn Mặt trận B5",
        "Artillery of the B-5 Front": "Pháo binh Mặt trận B5",
        "24B, 28th and 66th Regiments": "Trung đoàn 24B, 28 và 66",
        "95B Regiment": "Trung đoàn 95B",
        "Tank battalions of the B-3 Front": "Các tiểu đoàn xe tăng Mặt trận B3",
        "Tank battalions of the B-2 Front": "Các tiểu đoàn xe tăng Mặt trận B2",
        "69th Artillery Command": "Đoàn Pháo binh 69",
        "Dummy tanks": "Xe tăng giả",
      },
      kinds: {
        Division: "Sư đoàn #",
        "Tank Regiment": "Trung đoàn Tăng - Thiết giáp #",
        "Artillery Regiment": "Trung đoàn Pháo binh #",
      },
    },
    nlf: {
      whole: {
        "24th and 271st Regiments": "Trung đoàn 24 và 271",
        "Regiments in the Plain of Reeds": "Các trung đoàn ở Đồng Tháp Mười",
        "Dummy tanks": "Xe tăng giả",
      },
      kinds: { Division: "Sư đoàn #" },
    },
    southvietnamese: {
      whole: {
        "ARVN 42nd and 47th Regiments": "Trung đoàn 42 và 47 Bộ binh",
        "ARVN 40th and 41st Regiments": "Trung đoàn 40 và 41 Bộ binh",
        "7th and 17th Cavalry Squadrons": "Thiết đoàn 7 và 17 Kỵ binh",
        "Territorial troops of Pleiku": "Địa phương quân Pleiku",
        "Territorial troops of Saigon": "Địa phương quân Sài Gòn",
        "Dummy tanks": "Chiến xa giả",
      },
      kinds: {
        Division: "Sư đoàn # Bộ binh",
        Regiment: "Trung đoàn # Bộ binh",
        "Marine Brigade": "Lữ đoàn # Thủy quân Lục chiến",
        "Airborne Brigade": "Lữ đoàn # Nhảy dù",
        "Armoured Brigade": "Lữ đoàn # Kỵ binh",
        "Ranger Group": "Liên đoàn # Biệt động quân",
        "Cavalry Squadron": "Thiết đoàn # Kỵ binh",
      },
    },
  },
};
export default VIETNAMESE;
