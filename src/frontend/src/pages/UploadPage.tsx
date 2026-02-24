import React, { useState, useRef } from 'react';
import { Upload, Loader2, Video, Image as ImageIcon, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { useCreateVideoPost } from '../hooks/useQueries';
import { ExternalBlob } from '../backend.d';
import { toast } from 'sonner';
import { useNavigate } from '@tanstack/react-router';

export function UploadPage() {
  const navigate = useNavigate();
  const createPost = useCreateVideoPost();

  const [caption, setCaption] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('video/')) {
      toast.error('Please select a valid video file');
      return;
    }

    // Validate file size (max 100MB)
    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error('Video file size must be less than 100MB');
      return;
    }

    setVideoFile(file);
    
    // Create preview URL
    const url = URL.createObjectURL(file);
    setVideoPreview(url);
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file');
      return;
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error('Thumbnail file size must be less than 5MB');
      return;
    }

    setThumbnailFile(file);
    
    // Create preview URL
    const url = URL.createObjectURL(file);
    setThumbnailPreview(url);
  };

  const clearVideo = () => {
    setVideoFile(null);
    if (videoPreview) {
      URL.revokeObjectURL(videoPreview);
      setVideoPreview(null);
    }
    if (videoInputRef.current) {
      videoInputRef.current.value = '';
    }
  };

  const clearThumbnail = () => {
    setThumbnailFile(null);
    if (thumbnailPreview) {
      URL.revokeObjectURL(thumbnailPreview);
      setThumbnailPreview(null);
    }
    if (thumbnailInputRef.current) {
      thumbnailInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!videoFile) {
      toast.error('Please select a video file');
      return;
    }

    if (!thumbnailFile) {
      toast.error('Please select a thumbnail image');
      return;
    }

    try {
      setUploadProgress(0);

      // Read files as bytes
      const videoBytes = new Uint8Array(await videoFile.arrayBuffer());
      const thumbnailBytes = new Uint8Array(await thumbnailFile.arrayBuffer());

      // Create ExternalBlob instances with progress tracking
      const videoBlob = ExternalBlob.fromBytes(videoBytes).withUploadProgress((percentage) => {
        setUploadProgress(Math.floor(percentage / 2)); // Video is 50% of progress
      });

      const thumbnailBlob = ExternalBlob.fromBytes(thumbnailBytes).withUploadProgress(
        (percentage) => {
          setUploadProgress(50 + Math.floor(percentage / 2)); // Thumbnail is remaining 50%
        }
      );

      // Create the post
      await createPost.mutateAsync({
        caption: caption.trim(),
        videoBlob,
        thumbnailBlob,
      });

      toast.success('Video posted successfully!');
      
      // Clean up
      clearVideo();
      clearThumbnail();
      setCaption('');
      setUploadProgress(0);

      // Navigate to home
      navigate({ to: '/' });
    } catch (error) {
      console.error('Failed to upload video:', error);
      toast.error('Failed to upload video. Please try again.');
      setUploadProgress(0);
    }
  };

  const isUploading = createPost.isPending;

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-4xl font-display tracking-wide mb-2 text-gradient">
          Upload Video
        </h1>
        <p className="text-muted-foreground">Share your video with the community</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Video Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Video upload */}
            <div className="space-y-2">
              <Label htmlFor="video">
                Video File <span className="text-destructive">*</span>
              </Label>
              {videoPreview ? (
                <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                  <video src={videoPreview} controls className="w-full h-full" />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={clearVideo}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div
                  className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary transition-colors"
                  onClick={() => videoInputRef.current?.click()}
                >
                  <Video className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mb-2">
                    Click to select video file
                  </p>
                  <p className="text-xs text-muted-foreground">Max size: 100MB</p>
                </div>
              )}
              <Input
                ref={videoInputRef}
                id="video"
                type="file"
                accept="video/*"
                onChange={handleVideoChange}
                className="hidden"
                required
              />
            </div>

            {/* Thumbnail upload */}
            <div className="space-y-2">
              <Label htmlFor="thumbnail">
                Thumbnail Image <span className="text-destructive">*</span>
              </Label>
              {thumbnailPreview ? (
                <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                  <img
                    src={thumbnailPreview}
                    alt="Thumbnail preview"
                    className="w-full h-full object-cover"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={clearThumbnail}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div
                  className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary transition-colors"
                  onClick={() => thumbnailInputRef.current?.click()}
                >
                  <ImageIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mb-2">
                    Click to select thumbnail image
                  </p>
                  <p className="text-xs text-muted-foreground">Max size: 5MB</p>
                </div>
              )}
              <Input
                ref={thumbnailInputRef}
                id="thumbnail"
                type="file"
                accept="image/*"
                onChange={handleThumbnailChange}
                className="hidden"
                required
              />
            </div>

            {/* Caption */}
            <div className="space-y-2">
              <Label htmlFor="caption">Caption</Label>
              <Textarea
                id="caption"
                placeholder="Write a caption for your video..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={500}
                rows={4}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground text-right">
                {caption.length}/500
              </p>
            </div>

            {/* Upload progress */}
            {isUploading && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Uploading...</span>
                  <span className="text-primary font-semibold">{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="h-2" />
              </div>
            )}

            {/* Submit button */}
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => navigate({ to: '/' })}
                disabled={isUploading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={!videoFile || !thumbnailFile || isUploading}
              >
                {isUploading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Video
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
