# Store ID System Documentation

## Overview

The application now uses automatic store ID generation to ensure consistency and eliminate manual ID conflicts. Each store gets a unique, automatically generated ID when registered.

## How It Works

### 1. **Automatic ID Generation**
- When a store registers, Firestore automatically generates a unique document ID
- The document ID is also stored in the `id` field for consistency
- No manual ID input required from users

### 2. **Store Registration Process**
```typescript
// 1. Create Firebase Auth user
const userCredential = await createUserWithEmailAndPassword(auth, email, password);

// 2. Create store document with automatic ID
const storeData = {
  email,
  name: storeName,
  address,
  phone,
  businessHours,
  paymentStatus: "unconfirmed",
  accountStatus: "active",
  createdAt: new Date().toISOString(),
  lastLogin: new Date().toISOString(),
  surveyQuestions: []
};

const docRef = await addDoc(collection(db, "stores"), storeData);

// 3. Update document to include the auto-generated ID
await updateDoc(docRef, {
  id: docRef.id
});
```

### 3. **Store Login Process**
```typescript
// Find store by the id field (which matches the document ID)
const storeData = await getStoreByStoreId(storeId);
if (storeData) {
  // Login with email and password
  await signInWithEmailAndPassword(auth, storeData.email, password);
}
```

## Database Structure

### Firestore Collections

#### `stores` Collection
```javascript
{
  "auto-generated-doc-id": {
    "id": "auto-generated-doc-id",           // Same as document ID
    "email": "store@example.com",
    "name": "Store Name",
    "address": "Store Address",
    "phone": "123-456-7890",
    "businessHours": "9:00-18:00",
    "paymentStatus": "unconfirmed",
    "accountStatus": "active",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "lastLogin": "2024-01-01T00:00:00.000Z",
    "surveyQuestions": [],
    "googleMapsUrl": "https://maps.google.com/..."
  }
}
```

#### `surveys` Collection
```javascript
{
  "survey-doc-id": {
    "storeId": "auto-generated-doc-id",      // References store document ID
    "question_0": "Answer 1",
    "question_1": "Answer 2",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "reviewText": "Generated review...",
    "rating": 5
  }
}
```

#### `store-prompts` Collection
```javascript
{
  "auto-generated-doc-id": {                 // Same as store document ID
    "storeId": "auto-generated-doc-id",
    "reviewPrompt": "Custom review prompt...",
    "replyPrompt": "Custom reply prompt...",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

## Utility Functions

### `src/lib/storeUtils.ts`

#### `getStoreById(storeId: string)`
- Gets store by document ID
- Returns `StoreData | null`

#### `getStoreByEmail(email: string)`
- Gets store by email address
- Returns `StoreData | null`

#### `getStoreByStoreId(storeId: string)`
- Gets store by the `id` field (for login)
- Returns `StoreData | null`

#### `validateStoreId(storeId: string)`
- Validates store ID format
- Returns `boolean`

#### `generateReadableStoreId(storeName: string)`
- Generates readable ID from store name
- Returns `string`

## Migration from Manual IDs

### For Existing Stores
1. **No immediate action required** - existing stores continue to work
2. **Gradual migration** - new registrations use automatic IDs
3. **Backward compatibility** - login still works with existing IDs

### For New Stores
1. **Automatic ID generation** - no manual input required
2. **Unique IDs guaranteed** - Firestore ensures uniqueness
3. **Consistent structure** - all new stores follow the same pattern

## Benefits

### 1. **Eliminates ID Conflicts**
- No more "ID already exists" errors
- Automatic uniqueness guaranteed by Firestore

### 2. **Simplified Registration**
- No manual ID input required
- Reduced user friction during signup

### 3. **Consistent Data Structure**
- All stores have the same ID format
- Easier to query and manage

### 4. **Better Security**
- IDs are not predictable
- Reduces enumeration attacks

### 5. **Scalability**
- No need to manage ID sequences
- Handles any number of stores

## Usage Examples

### Store Registration
```typescript
// User fills form without ID field
const storeData = {
  email: "store@example.com",
  name: "My Store",
  // ... other fields
};

// Automatic ID generation
const docRef = await addDoc(collection(db, "stores"), storeData);
console.log("Generated Store ID:", docRef.id);
```

### Store Login
```typescript
// User enters the generated ID
const storeData = await getStoreByStoreId(enteredStoreId);
if (storeData) {
  await signInWithEmailAndPassword(auth, storeData.email, password);
}
```

### Survey Results
```typescript
// Query surveys by store document ID
const surveysQuery = query(
  collection(db, "surveys"),
  where("storeId", "==", storeDoc.id)
);
```

### Store Prompts
```typescript
// Get store-specific prompts using document ID
const prompts = await getStorePrompts(storeDoc.id);
```

## Error Handling

### Invalid Store ID
```typescript
if (!validateStoreId(storeId)) {
  throw new Error("Invalid store ID format");
}
```

### Store Not Found
```typescript
const store = await getStoreById(storeId);
if (!store) {
  throw new Error("Store not found");
}
```

## Future Enhancements

### 1. **Readable ID Generation**
- Generate human-readable IDs from store names
- Example: "my-store-123456"

### 2. **ID Customization**
- Allow stores to set custom readable IDs
- Validate uniqueness before assignment

### 3. **Bulk Operations**
- Support for bulk store creation
- Batch ID generation and assignment

### 4. **ID Analytics**
- Track ID usage patterns
- Monitor for potential conflicts

## Troubleshooting

### Common Issues

1. **Store ID Not Found**
   - Check if the ID was copied correctly
   - Verify the store exists in the database

2. **Login Failures**
   - Ensure the `id` field matches the document ID
   - Check if the store account is active

3. **Survey Data Missing**
   - Verify `storeId` references the correct document ID
   - Check survey collection permissions

### Debug Information
```typescript
// Log store information for debugging
console.log("Document ID:", docRef.id);
console.log("Store Data:", storeData);
console.log("ID Field:", storeData.id);
```
