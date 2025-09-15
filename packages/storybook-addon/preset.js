function config(entry = []) {
  return [...entry, require.resolve('./dist/index.js')];
}

function managerEntries(entry = []) {
  return [...entry, require.resolve('./dist/index.js')];
}

module.exports = {
  config,
  managerEntries,
};
