const idPattern = /^[a-z0-9]{15}$/;
const requestPattern = /^[A-Za-z0-9_-]{16,64}$/;

function checkFields(value, fields) {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).length !== fields.length ||
    !fields.every((key) => Object.prototype.hasOwnProperty.call(value, key))
  ) {
    throw new BadRequestError(
      "The request contains missing or unsupported fields."
    );
  }
}

function matches(value, pattern) {
  return typeof value === "string" && pattern.test(value);
}

function positiveCount(value, maximum) {
  return Number.isInteger(value) && value >= 1 && value <= maximum;
}

function findOne(app, collection, filter, params) {
  return app.findRecordsByFilter(collection, filter, "", 1, 0, params)[0];
}

function findOwnedOrder(app, user, id) {
  const order = findOne(app, "orders", "id = {:id} && user = {:user}", {
    id,
    user,
  });
  if (!order) throw new NotFoundError("Order unavailable.");
  return order;
}

function insert(app, collection, fields) {
  const record = new Record(app.findCollectionByNameOrId(collection));
  for (const key of Object.keys(fields)) record.set(key, fields[key]);
  app.save(record);
  return record;
}

module.exports = {
  idPattern,
  requestPattern,
  checkFields,
  matches,
  positiveCount,
  findOne,
  findOwnedOrder,
  insert,
};
