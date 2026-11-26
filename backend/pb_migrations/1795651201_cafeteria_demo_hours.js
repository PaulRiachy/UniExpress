migrate(
  (app) => {
    const schedules = app.findCollectionByNameOrId("store_hours");
    schedules.fields.getByName("closes_at").pattern =
      "^(([01][0-9]|2[0-3]):[0-5][0-9]|24:00)$";
    app.save(schedules);

    const [cafeteria] = app.findRecordsByFilter(
      "stores",
      "id = 's00000000000001' && name = 'Cafeteria'",
      "",
      1,
      0
    );
    if (!cafeteria) return;
    const hours = app.findRecordsByFilter(
      "store_hours",
      "store = {:store}",
      "",
      7,
      0,
      { store: cafeteria.id }
    );
    for (let weekday = 0; weekday < 7; weekday++) {
      const record =
        hours.find((row) => row.getInt("weekday") === weekday) ||
        new Record(schedules);
      record.set("store", cafeteria.id);
      record.set("weekday", weekday);
      record.set("opens_at", "00:00");
      record.set("closes_at", "24:00");
      record.set("is_closed", false);
      app.save(record);
    }
  },
  () => {
    throw new Error(
      "Restore a reviewed backup to recover previous store hours."
    );
  }
);
