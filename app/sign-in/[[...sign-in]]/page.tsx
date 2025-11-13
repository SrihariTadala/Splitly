import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary mb-2">EasySplit</h1>
          <p className="text-gray-600">Sign in to your account</p>
        </div>
        <SignIn />
      </div>
    </div>
  );
}
