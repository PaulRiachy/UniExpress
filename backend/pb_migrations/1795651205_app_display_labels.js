migrate(
  (app) => {
    for (const [index, letter] of [..."ABCDEF"].entries()) {
      const id = `b${String(index + 1).padStart(14, "0")}`;
      const [building] = app.findRecordsByFilter(
        "buildings",
        "id = {:id} && (code = {:oldCode} || name = {:oldName})",
        "",
        1,
        0,
        { id, oldCode: `DEMO-${letter}`, oldName: `Demo Building ${letter}` }
      );
      if (!building) continue;

      if (building.getString("code") === `DEMO-${letter}`) {
        const baseCode = `BLDG-${letter}`;
        let code = baseCode;
        let suffix = 2;
        while (
          app.findRecordsByFilter("buildings", "code = {:code}", "", 1, 0, {
            code,
          }).length
        ) {
          code = `${baseCode}-${suffix++}`;
        }
        building.set("code", code);
      }
      if (building.getString("name") === `Demo Building ${letter}`) {
        building.set("name", `Building ${letter}`);
      }
      app.save(building);
    }

    const labels = [
      ["orders", "courier_name", "Nour (demo)", "Nour"],
      ["wallet_transactions", "description", "Demo wallet top-up", "Wallet top-up"],
      ["stores", "description", "Synthetic campus demo service.", ""],
      ["products", "description", "Synthetic demo product.", ""],
    ];
    for (const [collection, field, previous, label] of labels) {
      const records = app.findRecordsByFilter(
        collection,
        `${field} = {:previous}`,
        "",
        0,
        0,
        { previous }
      );
      for (const record of records) {
        record.set(field, label);
        app.save(record);
      }
    }
  },
  () => {
    throw new Error("Display labels are forward-only to preserve later edits.");
  }
);
