const fs = require('fs')
const path = require('path')

const CONTACTS_FILE = path.join(__dirname, 'contacts.json')

/**
 * Read and parse contacts.json
 */
function readContacts() {
  try {
    if (!fs.existsSync(CONTACTS_FILE)) {
      const defaultContacts = {
        agent: null,
        rpo: null,
        tenant: null,
        test: null
      }
      fs.writeFileSync(CONTACTS_FILE, JSON.stringify(defaultContacts, null, 2))
      return defaultContacts
    }
    const data = fs.readFileSync(CONTACTS_FILE, 'utf8')
    return JSON.parse(data)
  } catch (err) {
    console.error('Error reading contacts:', err)
    throw err
  }
}

/**
 * Write updated contacts to contacts.json
 */
function writeContacts(data) {
  try {
    fs.writeFileSync(CONTACTS_FILE, JSON.stringify(data, null, 2))
  } catch (err) {
    console.error('Error writing contacts:', err)
    throw err
  }
}

/**
 * Get contact status - returns boolean flags for each contact
 */
function getContactStatus() {
  const contacts = readContacts()
  return {
    agent: contacts.agent !== null,
    rpo: contacts.rpo !== null,
    tenant: contacts.tenant !== null,
    test: contacts.test !== null
  }
}

/**
 * Get a specific contact by type
 */
function getContact(type) {
  const contacts = readContacts()
  if (!['agent', 'rpo', 'tenant', 'test'].includes(type)) {
    throw new Error(`Invalid contact type: ${type}`)
  }
  return contacts[type]
}

/**
 * Save or update a contact
 */
function saveContact(type, contactData) {
  if (!['agent', 'rpo', 'tenant', 'test'].includes(type)) {
    throw new Error(`Invalid contact type: ${type}`)
  }

  // Validate required fields
  if (!contactData.firstName || !contactData.lastName || !contactData.email) {
    throw new Error('Missing required fields: firstName, lastName, email')
  }

  // Test contact requires password
  if (type === 'test' && !contactData.password) {
    throw new Error('Test contact requires password field')
  }

  const contacts = readContacts()
  contacts[type] = {
    firstName: contactData.firstName.trim(),
    lastName: contactData.lastName.trim(),
    email: contactData.email.trim(),
    ...(type === 'test' && { password: contactData.password })
  }

  writeContacts(contacts)
  return contacts[type]
}

module.exports = {
  readContacts,
  writeContacts,
  getContactStatus,
  getContact,
  saveContact
}
