export const documents = {
    fields: [
        { name: 'id', type: 'int', isPrimary: true, autoIncrement: true },
        { name: 'name', type: 'string' },
        { name: 'date', type: 'datetime' },
        { name: 'url', type: 'string' },
        { name: 'uploadedBy', type: 'string' },
        { name: 'meta', type: 'string' },
        { name: 'uploadedOn', type: 'datetime', defaultValue: "NOW()" }
    ],
    insertableFields: ['name', 'date', 'url', 'uploadedBy', 'meta', 'uploadedOn'],
    updatableFields: ['name', 'date', 'url', 'uploadedBy', 'meta', 'uploadedOn'],
    massUpdateable: false,
    massDeletable: false,
    usesConnection: 'default'
};
