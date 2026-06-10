export function checkCredentials(username: string, password: string): boolean {
  const expectedUsername = process.env.APP_USERNAME;
  const expectedPassword = process.env.APP_PASSWORD;
  if (!expectedUsername || !expectedPassword) {
    throw new Error("APP_USERNAME / APP_PASSWORD are not set");
  }
  return username === expectedUsername && password === expectedPassword;
}
