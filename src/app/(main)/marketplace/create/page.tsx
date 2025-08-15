import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import CreateAdForm from "@/components/create-ad-form";

export default function CreateAdPage() {
  return (
    <div className="p-4 sm:p-6">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Create a New Ad</CardTitle>
          <CardDescription>
            Fill out the form below to post a new item on the marketplace. Your ad will be reviewed by our AI moderation system.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateAdForm />
        </CardContent>
      </Card>
    </div>
  );
}
