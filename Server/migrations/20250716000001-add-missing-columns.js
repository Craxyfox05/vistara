export const up = async (queryInterface, Sequelize) => {
  let table = await queryInterface.describeTable('users');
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

  table = await queryInterface.describeTable('services');
  if (!table.created_by) {
    await queryInterface.addColumn('services', 'created_by', {
      type: Sequelize.DataTypes.INTEGER,
      allowNull: true,
    });
  }

  table = await queryInterface.describeTable('appointments');
  if (!table.duration) {
    await queryInterface.addColumn('appointments', 'duration', {
      type: Sequelize.DataTypes.INTEGER,
      allowNull: true,
    });
  }

  table = await queryInterface.describeTable('staff_attendances');
  if (!table.approval_status) {
    await queryInterface.addColumn('staff_attendances', 'approval_status', {
      type: Sequelize.DataTypes.ENUM('pending', 'approved', 'rejected'),
      defaultValue: 'pending',
    });
  }
};

export const down = async (queryInterface, Sequelize) => {
  let table = await queryInterface.describeTable('users');
  if (table.permissions) {
    await queryInterface.removeColumn('users', 'permissions');
  }
  if (table.must_change_password) {
    await queryInterface.removeColumn('users', 'must_change_password');
  }

  table = await queryInterface.describeTable('services');
  if (table.created_by) {
    await queryInterface.removeColumn('services', 'created_by');
  }

  table = await queryInterface.describeTable('appointments');
  if (table.duration) {
    await queryInterface.removeColumn('appointments', 'duration');
  }

  table = await queryInterface.describeTable('staff_attendances');
  if (table.approval_status) {
    await queryInterface.removeColumn('staff_attendances', 'approval_status');
  }
};
