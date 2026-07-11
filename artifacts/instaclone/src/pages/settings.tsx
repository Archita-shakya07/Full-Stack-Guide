import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/hooks/use-auth";
import { useUpdateCurrentUser, useDeleteCurrentUser } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user-card";
import { ObjectUploader } from "@workspace/object-storage-web";
import { Settings as SettingsIcon, AlertCircle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

const profileSchema = z.object({
  name: z.string().min(1, "Name cannot be empty"),
  bio: z.string().max(200, "Bio is too long").optional(),
  location: z.string().max(100).optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function Settings() {
  const { user, refetch } = useAuth();
  const [_, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const updateProfile = useUpdateCurrentUser();
  const deleteAccount = useDeleteCurrentUser();

  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);

  const { register, handleSubmit, reset, formState: { isSubmitting, isDirty } } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      bio: "",
      location: "",
    }
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name || "",
        bio: user.bio || "",
        location: user.location || "",
      });
      setAvatarPath(user.avatarUrl);
    }
  }, [user, reset]);

  const onSubmit = (data: ProfileFormValues) => {
    updateProfile.mutate({ 
      data: { 
        ...data, 
        avatarUrl: avatarPath || undefined 
      } 
    }, {
      onSuccess: () => {
        refetch(); // Refresh auth user
        alert("Profile updated successfully!");
      }
    });
  };

  const handleAvatarUploadParams = async (file: File) => {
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
      meta: { objectPath: data.objectPath }
    };
  };

  const handleDeleteAccount = () => {
    const confirmName = prompt(`Type your username (${user?.username}) to confirm account deletion. This is permanent.`);
    if (confirmName === user?.username) {
      deleteAccount.mutate(undefined, {
        onSuccess: () => {
          queryClient.clear();
          setLocation("/login");
        }
      });
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 md:py-12 animate-in-fade">
      <div className="flex items-center gap-3 mb-8 pb-4 border-b border-border/50">
        <SettingsIcon className="w-8 h-8 text-primary" />
        <h1 className="font-serif text-3xl font-bold text-foreground">Settings</h1>
      </div>

      <div className="bg-card border border-border shadow-sm rounded-3xl p-6 md:p-10 mb-8">
        <h2 className="text-xl font-serif font-semibold mb-6">Profile Picture</h2>
        <div className="flex items-center gap-8 mb-8">
          <UserAvatar user={{...user, avatarUrl: avatarPath}} size="xl" />
          <div className="flex-1">
            <div className="bg-muted/30 border border-border rounded-xl p-4 overflow-hidden relative">
               <ObjectUploader
                  onGetUploadParameters={handleAvatarUploadParams}
                  onComplete={(result: any) => {
                    if (result.successful && result.successful.length > 0) {
                      const path = result.successful[0].meta?.objectPath;
                      if (path) {
                        setAvatarPath(path);
                        // Auto-save just the avatar
                        updateProfile.mutate({ data: { avatarUrl: path } }, {
                          onSuccess: () => refetch()
                        });
                      }
                    }
                  }}
                  allowedFileTypes={['image/*']}
                  maxNumberOfFiles={1}
                />
            </div>
            <p className="text-xs text-muted-foreground mt-2 px-2">Update your avatar. Square images work best.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pt-6 border-t border-border">
          <h2 className="text-xl font-serif font-semibold mb-2">Personal Information</h2>
          
          <div className="space-y-2">
            <Label htmlFor="name">Display Name</Label>
            <Input id="name" {...register("name")} className="bg-muted/20 text-base" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea 
              id="bio" 
              {...register("bio")} 
              className="resize-none bg-muted/20 text-base" 
              placeholder="Tell us a little about yourself"
              maxLength={200}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Input id="location" {...register("location")} placeholder="e.g. San Francisco, CA" className="bg-muted/20 text-base" />
          </div>

          <div className="pt-4 flex justify-end">
            <Button 
              type="submit" 
              disabled={isSubmitting || updateProfile.isPending || (!isDirty && avatarPath === user.avatarUrl)}
              className="px-8 rounded-full"
            >
              {(isSubmitting || updateProfile.isPending) ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>

      {/* Danger Zone */}
      <div className="border border-destructive/30 bg-destructive/5 rounded-3xl p-6 md:p-8">
        <h2 className="text-xl font-serif font-semibold text-destructive flex items-center gap-2 mb-2">
          <AlertCircle className="w-5 h-5" /> Danger Zone
        </h2>
        <p className="text-sm text-muted-foreground mb-6">Permanently delete your account and all your posts, comments, and data. This cannot be undone.</p>
        <Button 
          variant="destructive" 
          onClick={handleDeleteAccount}
          disabled={deleteAccount.isPending}
          className="rounded-full shadow-none"
        >
          {deleteAccount.isPending ? "Deleting..." : "Delete Account"}
        </Button>
      </div>
    </div>
  );
}
