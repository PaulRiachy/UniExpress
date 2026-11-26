migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    users.fields.add(new BoolField({ name: "dark_mode" }));
    app.save(users);
  },
  () => {
    throw new Error(
      "Restore a reviewed backup to recover the previous profile schema."
    );
  }
);
