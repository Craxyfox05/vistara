export const up = async (queryInterface, Sequelize) => {
  const table = await queryInterface.describeTable('users');
  if (!table.permissions) {
    await queryInterface.addColumn('users', 'permissions', {
      type: Sequelize.DataTypes.TEXT,
      defaultValue: '[]',
    });
  }
  if (!table.must_change_password) {
    await queryInterface.addColumn('users', 'must_change_password', {
      type: Sequelize.DataTypes.BOOLEAN,
      defaultValue: true,
    });
  }
};

export const down = async (queryInterface, Sequelize) => {
  const table = await queryInterface.describeTable('users');
  if (table.permissions) {
    await queryInterface.removeColumn('users', 'permissions');
  }
  if (table.must_change_password) {
    await queryInterface.removeColumn('users', 'must_change_password');
  }
};
