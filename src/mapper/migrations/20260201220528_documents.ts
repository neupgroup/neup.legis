import { TableMigrator } from '@neupgroup/mapper/dist/index.js';

export async function up() {
  const migrator = new TableMigrator('documents');
  
  // Define columns
  migrator.addColumn('id').type('int').autoIncrement().isPrimary();
  migrator.addColumn('name').type('string');
  migrator.addColumn('date').type('datetime');
  migrator.addColumn('url').type('string');
  migrator.addColumn('uploadedBy').type('string');
  migrator.addColumn('meta').type('string');
  migrator.addColumn('uploadedOn').type('datetime').default('NOW()');
  
  // Execute changes
  await migrator.exec();
}

export async function down() {
  const migrator = new TableMigrator('documents');
  await migrator.drop().exec();
}
