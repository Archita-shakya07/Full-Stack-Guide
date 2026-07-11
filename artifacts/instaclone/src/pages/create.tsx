import { useState } from "react";
import { useLocation } from "wouter";
import { ObjectUploader } from "@workspace/object-storage-web";
import { useCreatePost, getListFeedQueryKey, getListUserPostsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { getImageUrl } from "@/lib/utils";
import { ArrowLeft, ImagePlus, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";

export default function CreatePost() {
  const [_, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createPost = useCreatePost();
  const { user } = useAuth();
  
  const [caption, setCaption] = useState("");
  const [uploadedPath, setUploadedPath] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  const handlePublish = () => {
    if (!uploadedPath) return;
    setIsPublishing(true);
    
    createPost.mutate({ data: { imageUrl: uploadedPath, caption } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListFeedQueryKey() });
        if (user) {
          queryClient.invalidateQueries({ queryKey: getListUserPostsQueryKey(user.username) });
        }
        setLocation("/");
      },
      onError: () => {
        setIsPublishing(false);
        alert("Failed to publish post.");
      }
    });
  };

  const getUploadParams = async (file: File) => {
    const res = await fetch("/api/storage/uploads/request-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: file.name,
        size: file.size,
        contentType: file.type,
      }),
    });
    const data = await res.json();
    return {
      method: "PUT",
      url: data.uploadURL,
      headers: { "Content-Type": file.type },
      // Store the object path to use when upload completes
      meta: { objectPath: data.objectPath }
    };
  };

  return (
    <div className="max-w-2xl mx-auto py-6 px-4 md:py-10 animate-in-fade">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild className="rounded-full">
            <Link href="/"><ArrowLeft className="w-5 h-5" /></Link>
          </Button>
          <h1 className="font-serif text-3xl font-bold">New Post</h1>
        </div>
        
        {uploadedPath && (
          <Button 
            onClick={handlePublish} 
            disabled={isPublishing}
            className="rounded-full px-6 shadow-md"
          >
            {isPublishing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Publish
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left: Image Upload/Preview */}
        <div className="space-y-4">
          <Label className="text-base font-semibold">Photo</Label>
          <div className="aspect-square rounded-2xl border-2 border-dashed border-border overflow-hidden bg-muted/20 relative flex flex-col items-center justify-center">
            {uploadedPath ? (
              <img 
                src={getImageUrl(uploadedPath)} 
                alt="Upload preview" 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-4">
                <ObjectUploader
                  onGetUploadParameters={getUploadParams}
                  onComplete={(result: any) => {
                    // Look through successful uploads to find the objectPath
                    if (result.successful && result.successful.length > 0) {
                      const file = result.successful[0];
                      // Fetch the response or the meta we passed
                      const path = file.meta?.objectPath;
                      if (path) setUploadedPath(path);
                    }
                  }}
                  allowedFileTypes={['image/*']}
                  maxNumberOfFiles={1}
                />
              </div>
            )}
          </div>
          {uploadedPath && (
            <Button variant="outline" size="sm" onClick={() => setUploadedPath(null)} className="w-full">
              Choose different photo
            </Button>
          )}
        </div>

        {/* Right: Caption */}
        <div className="space-y-4">
          <Label htmlFor="caption" className="text-base font-semibold">Caption</Label>
          <Textarea 
            id="caption"
            placeholder="Write a caption..."
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="min-h-[150px] resize-none text-base bg-card border-border rounded-xl shadow-sm focus-visible:ring-primary"
            maxLength={2200}
          />
          <div className="text-right text-xs text-muted-foreground">
            {caption.length} / 2200
          </div>
          
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mt-6">
            <h3 className="font-serif font-semibold text-primary mb-1">Tips for a great post</h3>
            <ul className="text-sm text-muted-foreground space-y-2 list-disc list-inside pl-4 mt-2">
              <li>High-quality photos work best</li>
              <li>Add a thoughtful caption to tell the story</li>
              <li>Keep it authentic and tactile</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
