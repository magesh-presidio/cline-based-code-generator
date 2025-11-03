# BBT-1 Implementation Guide: Integrating Password Encoding Fix

## Overview

This guide provides step-by-step instructions for integrating the BBT-1 password encoding fix into authentication workflows. The fix addresses the issue where passwords containing special characters (@, #, $, %, &, etc.) were being truncated or corrupted during transmission.

## Quick Start

### Installation
The authentication encoder utility is already integrated into the repository at:
- **Source**: `src/utils/auth-encoder.ts`
- **Tests**: `src/utils/auth-encoder.test.ts`

### Basic Import
```typescript
import { encodePassword, decodePassword, encodeCredentials } from '@/utils/auth-encoder';
```

## Integration Scenarios

### Scenario 1: Client-Side Form Submission

When implementing a login form, encode credentials before sending to the server:

```typescript
// LoginForm.tsx (or similar component)
import { encodeCredentials, AuthEncodingError } from '@/utils/auth-encoder';

async function handleSubmit(event: FormEvent) {
  event.preventDefault();
  
  const username = event.target.username.value;
  const password = event.target.password.value;
  
  try {
    // Encode credentials before transmission
    const credentials = encodeCredentials(username, password);
    
    // Send encoded credentials to API
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: credentials.username,
        password: credentials.password,
      }),
    });
    
    if (response.ok) {
      // Handle successful login
      const data = await response.json();
      onLoginSuccess(data);
    } else {
      // Handle login failure
      onLoginError('Invalid credentials');
    }
  } catch (error) {
    if (error instanceof AuthEncodingError) {
      // Handle encoding error
      console.error('Failed to encode credentials:', error.message);
      onLoginError('Invalid input. Please check your credentials.');
    } else {
      // Handle other errors
      console.error('Login failed:', error);
      onLoginError('An unexpected error occurred');
    }
  }
}
```

### Scenario 2: API Query Parameters

When passing credentials as URL query parameters:

```typescript
import { encodePassword } from '@/utils/auth-encoder';

async function authenticateUser(email: string, password: string) {
  // Encode both email and password for URL safety
  const encodedEmail = encodeURIComponent(email);
  const encodedPassword = encodePassword(password);
  
  // Construct URL with encoded parameters
  const url = `/api/auth/login?email=${encodedEmail}&password=${encodedPassword}`;
  
  const response = await fetch(url, {
    method: 'GET',
    credentials: 'include',
  });
  
  return response.json();
}
```

### Scenario 3: Server-Side Decoding

When receiving encoded credentials on the server:

```typescript
import { decodePassword, AuthEncodingError } from '@/utils/auth-encoder';

async function handleLoginRequest(req: Request, res: Response) {
  try {
    const { username, password: encodedPassword } = req.body;
    
    // Decode the password
    const password = decodePassword(encodedPassword);
    
    // Decode username (using standard decodeURIComponent)
    const decodedUsername = decodeURIComponent(username);
    
    // Perform authentication with decoded credentials
    const user = await authenticateUser(decodedUsername, password);
    
    if (user) {
      res.json({ success: true, user });
    } else {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  } catch (error) {
    if (error instanceof AuthEncodingError) {
      res.status(400).json({ 
        success: false, 
        message: 'Malformed credentials' 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'Server error' 
      });
    }
  }
}
```

### Scenario 4: OAuth/Token-Based Authentication

When working with OAuth or token-based systems:

```typescript
import { encodePassword, decodePassword } from '@/utils/auth-encoder';

// Client-side: Exchange password for token
async function getAuthToken(username: string, password: string) {
  const encodedPassword = encodePassword(password);
  
  const response = await fetch('/api/auth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: `grant_type=password&username=${encodeURIComponent(username)}&password=${encodedPassword}`,
  });
  
  return response.json();
}

// Server-side: Validate credentials and issue token
async function issueToken(req: Request, res: Response) {
  const { username, password: encodedPassword } = parseFormData(req);
  
  try {
    const password = decodePassword(encodedPassword);
    const isValid = await validateCredentials(username, password);
    
    if (isValid) {
      const token = generateJWT(username);
      res.json({ access_token: token, token_type: 'Bearer' });
    } else {
      res.status(401).json({ error: 'invalid_grant' });
    }
  } catch (error) {
    res.status(400).json({ error: 'invalid_request' });
  }
}
```

### Scenario 5: Password Change/Reset Flows

When implementing password change functionality:

```typescript
import { encodePassword, AuthEncodingError } from '@/utils/auth-encoder';

async function changePassword(oldPassword: string, newPassword: string) {
  try {
    // Encode both old and new passwords
    const encodedOldPassword = encodePassword(oldPassword);
    const encodedNewPassword = encodePassword(newPassword);
    
    const response = await fetch('/api/user/password', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getAuthToken()}`,
      },
      body: JSON.stringify({
        oldPassword: encodedOldPassword,
        newPassword: encodedNewPassword,
      }),
    });
    
    if (response.ok) {
      return { success: true, message: 'Password changed successfully' };
    } else {
      return { success: false, message: 'Failed to change password' };
    }
  } catch (error) {
    if (error instanceof AuthEncodingError) {
      return { 
        success: false, 
        message: 'Invalid password format. Please check for special characters.' 
      };
    }
    throw error;
  }
}
```

## Best Practices

### 1. Always Encode Before Transmission
```typescript
// ✅ GOOD
const encoded = encodePassword(password);
sendToServer(encoded);

// ❌ BAD
sendToServer(password); // Raw password with special chars
```

### 2. Use Safe Encoding to Prevent Double-Encoding
```typescript
import { safeEncodePassword } from '@/utils/auth-encoder';

// This prevents double-encoding if password is already encoded
const encoded = safeEncodePassword(possiblyEncodedPassword);
```

### 3. Validate Input Before Encoding
```typescript
import { encodePassword, AuthEncodingError } from '@/utils/auth-encoder';

function validateAndEncode(password: string): string {
  if (!password || password.trim() === '') {
    throw new Error('Password cannot be empty');
  }
  
  try {
    return encodePassword(password);
  } catch (error) {
    if (error instanceof AuthEncodingError) {
      throw new Error('Invalid password format');
    }
    throw error;
  }
}
```

### 4. Handle Errors Gracefully
```typescript
import { AuthEncodingError } from '@/utils/auth-encoder';

try {
  const encoded = encodePassword(userInput);
  // ... proceed with authentication
} catch (error) {
  if (error instanceof AuthEncodingError) {
    // User-friendly error message
    showError('Please check your password and try again');
    console.error('Encoding error:', error.message);
  } else {
    // Unexpected error
    showError('An unexpected error occurred');
    console.error('Unexpected error:', error);
  }
}
```

### 5. Log Safely (Never Log Raw Passwords)
```typescript
import { encodePassword } from '@/utils/auth-encoder';

function authenticateUser(username: string, password: string) {
  // ✅ GOOD - Only log non-sensitive info
  console.log('Authentication attempt for user:', username);
  
  // ❌ BAD - Never log raw passwords
  // console.log('Password:', password);
  
  const encoded = encodePassword(password);
  // Even encoded passwords shouldn't be logged in production
  // console.log('Encoded password:', encoded);
  
  return performAuthentication(username, encoded);
}
```

## Testing Your Integration

### Unit Test Example
```typescript
import { expect } from 'chai';
import { encodePassword, decodePassword } from '@/utils/auth-encoder';

describe('Authentication Integration', () => {
  it('should handle BBT-1 test case credentials', () => {
    const username = 'testuser@example.com';
    const password = 'P@ssw0rd#123';
    
    // Encode
    const encodedPassword = encodePassword(password);
    
    // Verify encoding
    expect(encodedPassword).to.not.include('@');
    expect(encodedPassword).to.not.include('#');
    
    // Decode
    const decodedPassword = decodePassword(encodedPassword);
    
    // Verify decoding
    expect(decodedPassword).to.equal(password);
  });
  
  it('should handle all special characters', () => {
    const specialChars = ['@', '#', '$', '%', '&', '+', '='];
    
    specialChars.forEach(char => {
      const password = `test${char}password`;
      const encoded = encodePassword(password);
      const decoded = decodePassword(encoded);
      
      expect(decoded).to.equal(password);
    });
  });
});
```

### Integration Test Example
```typescript
describe('Login Flow Integration', () => {
  it('should successfully authenticate with special characters', async () => {
    const credentials = {
      username: 'user@example.com',
      password: 'P@ssw0rd#123'
    };
    
    // Encode credentials
    const encoded = encodeCredentials(credentials.username, credentials.password);
    
    // Simulate API call
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(encoded)
    });
    
    expect(response.status).to.equal(200);
    const data = await response.json();
    expect(data.success).to.be.true;
  });
});
```

## Troubleshooting

### Issue: Double-Encoding
**Symptom**: Authentication fails even with correctly encoded passwords

**Solution**: Use `safeEncodePassword` or check if already encoded before encoding again
```typescript
import { isAlreadyEncoded, encodePassword } from '@/utils/auth-encoder';

const password = getUserInput();
const encoded = isAlreadyEncoded(password) 
  ? password 
  : encodePassword(password);
```

### Issue: Malformed URI Error
**Symptom**: `AuthEncodingError: Failed to decode password: malformed encoded string`

**Solution**: Ensure the password was properly encoded before attempting to decode
```typescript
try {
  const decoded = decodePassword(encodedPassword);
} catch (error) {
  if (error.message.includes('malformed')) {
    // Password was not properly encoded
    console.error('Invalid encoded password format');
  }
}
```

### Issue: Special Characters Still Causing Issues
**Symptom**: Authentication fails with specific special characters

**Solution**: Verify that `encodeURIComponent` is being used (not `escape` or `encodeURI`)
```typescript
// ✅ CORRECT
const encoded = encodeURIComponent(password);

// ❌ WRONG - Don't use these
const wrong1 = escape(password);        // Deprecated
const wrong2 = encodeURI(password);     // Doesn't encode all necessary chars
```

## Migration Guide

If you have existing authentication code that doesn't use proper encoding:

### Before (Broken)
```typescript
async function login(username, password) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password })  // ❌ No encoding
  });
  return response.json();
}
```

### After (Fixed)
```typescript
import { encodeCredentials } from '@/utils/auth-encoder';

async function login(username, password) {
  const credentials = encodeCredentials(username, password);  // ✅ Proper encoding
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials)
  });
  return response.json();
}
```

## API Reference

For detailed API documentation, see the JSDoc comments in `src/utils/auth-encoder.ts` or refer to the following functions:

- `encodePassword(password: string): string`
- `decodePassword(encodedPassword: string): string`
- `encodeCredentials(username: string, password: string): { username: string; password: string }`
- `isAlreadyEncoded(value: string): boolean`
- `safeEncodePassword(password: string): string`
- `class AuthEncodingError extends Error`

## Support

For issues or questions about the BBT-1 fix:
1. Check the test file for usage examples: `src/utils/auth-encoder.test.ts`
2. Review the fix summary: `BBT-1_FIX_SUMMARY.md`
3. Run the test suite to verify functionality: `npm run compile-tests && npx mocha out/src/utils/auth-encoder.test.js --no-config`

## Conclusion

By following this implementation guide, you can ensure that all authentication flows in your application properly handle passwords with special characters, resolving the BBT-1 issue and preventing future related bugs.
