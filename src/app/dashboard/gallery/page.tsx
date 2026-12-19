'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { SmartImage } from '@/components/ui/smart-image'
import { 
  Search, 
  Download, 
  Image as ImageIcon, 
  Grid3X3, 
  List, 
  StretchHorizontal,
  Filter,
  Trash2,
  Eye,
  Copy,
  Share,
  MoreHorizontal,
  Video as VideoIcon,
  Loader2
} from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useRef } from 'react'
import { SkeletonCard } from '@/components/ui/skeleton-card'
import { VideoGalleryCard } from '@/components/video/VideoGalleryCard'
import { toast } from 'sonner'

interface GeneratedImage {
  id: string
  prompt: string
  imageUrl: string
  
  // Enhanced metadata fields
  width?: number
  height?: number
  fileSize?: number
  generationDuration?: number
  originalTempUrl?: string
  
  generationParams: {
    model: string
    aspectRatio: string
    steps: number
    seed?: number
    style: string
  }
  creditsUsed: number
  createdAt: string
}

interface FilterState {
  search: string
  model: string
  aspectRatio: string
  dateRange: string
  sortBy: string
}

interface GeneratedVideo {
  id: string
  prompt: string
  videoUrl: string
  thumbnailUrl?: string
  duration: number
  aspectRatio: string
  fps: number
  creditsUsed: number
  createdAt: string
  generationParams?: any
  model?: string
  originalTempUrl?: string
}

export default function GalleryPage() {
  const { data: session } = useSession()
  const [images, setImages] = useState<GeneratedImage[]>([])
  const [filteredImages, setFilteredImages] = useState<GeneratedImage[]>([])
  const [videos, setVideos] = useState<GeneratedVideo[]>([])
  const [filteredVideos, setFilteredVideos] = useState<GeneratedVideo[]>([])
  // Track the total number of videos that match the current filters (reported by the API)
  const [videoTotalCount, setVideoTotalCount] = useState<number | null>(null)
  // Track total images as well
  const [imageTotalCount, setImageTotalCount] = useState<number | null>(null)
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set<string>())
  const [selectedVideos, setSelectedVideos] = useState<Set<string>>(new Set<string>())
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null)
  const [selectedVideo, setSelectedVideo] = useState<GeneratedVideo | null>(
    null
  )
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [imagePage, setImagePage] = useState(1)
  const [hasMoreImages, setHasMoreImages] = useState(true)
  const [videoPage, setVideoPage] = useState(1)
  const [hasMoreVideos, setHasMoreVideos] = useState(true)

  const observer = useRef<IntersectionObserver>()
  const lastImageElementRef = useCallback(
    (node: Element | null) => {
      if (loading) return
      if (observer.current) observer.current.disconnect()
      observer.current = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting && hasMoreImages) {
          setImagePage(prevPage => prevPage + 1)
        }
      })
      if (node) observer.current.observe(node)
    },
    [loading, hasMoreImages]
  )

  const lastVideoElementRef = useCallback(
    (node: Element | null) => {
      if (loading) return
      if (observer.current) observer.current.disconnect()
      observer.current = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting && hasMoreVideos) {
          setVideoPage(prevPage => prevPage + 1)
        }
      })
      if (node) observer.current.observe(node)
    },
    [loading, hasMoreVideos]
  )

  const imagesFetchedRef = useRef(false)
  const videosFetchedRef = useRef(false)
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'wide'>('grid')
  const [showFilters, setShowFilters] = useState(false)
  const [activeTab, setActiveTab] = useState<'images' | 'videos'>('images')
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    model: 'all',
    aspectRatio: 'all',
    dateRange: 'all',
    sortBy: 'newest'
  })

  // Fetch images from API
  const fetchImages = useCallback(
    async (page: number) => {
      if (!hasMoreImages && page > 1) return
      if (page > 1) {
        setLoadingMore(true)
      }
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: '20',
          sortBy: filters.sortBy,
        });
        if (filters.search) params.append('search', filters.search);
        if (filters.model !== 'all') params.append('modelId', filters.model);
        if (filters.aspectRatio !== 'all') params.append('aspectRatio', filters.aspectRatio);
        
        if (page === 1) {
          // First page load – trigger global loading state so the UI shows a placeholder instead of 0
          setLoading(true)
        }

        const response = await fetch(`/api/gallery?${params.toString()}`)
        const data = await response.json()

        if (data.success) {
          setImages(prev => (page === 1 ? data.images : [...prev, ...data.images]))
          setFilteredImages(prev =>
            page === 1 ? data.images : [...prev, ...data.images]
          )
          setHasMoreImages(data.pagination.hasNext)

          // Store image total count (only need on first page)
          if (page === 1 && typeof data.pagination?.total === 'number') {
            setImageTotalCount(data.pagination.total)
          }
        }
      } catch (error) {
        console.error('Failed to fetch images:', error)
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [hasMoreImages, filters]
  )

  // Fetch videos
  const fetchVideos = useCallback(
    async (page: number) => {
      if (!hasMoreVideos && page > 1) return
      if (page > 1) {
        setLoadingMore(true)
      }
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: '20',
          sortBy: filters.sortBy,
        });
        if (filters.search) params.append('search', filters.search);
        if (filters.model !== 'all') params.append('modelId', filters.model);
        if (filters.aspectRatio !== 'all') params.append('aspectRatio', filters.aspectRatio);

        if (page === 1) {
          // First page load – trigger global loading state so the UI shows a placeholder instead of 0
          setLoading(true)
        }

        const res = await fetch(`/api/video/gallery?${params.toString()}`)
        const json = await res.json()
        if (json.success) {
          setVideos(prev => (page === 1 ? json.videos : [...prev, ...json.videos]))
          setFilteredVideos(prev =>
            page === 1 ? json.videos : [...prev, ...json.videos]
          )
          setHasMoreVideos(json.pagination.hasNextPage)

          // Store the total count for UI display (only need to set on first page)
          if (page === 1 && typeof json.pagination?.totalCount === 'number') {
            setVideoTotalCount(json.pagination.totalCount)
          }
        }
      } catch (err) {
        console.error('Failed to fetch videos', err)
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [hasMoreVideos, filters]
  )

  useEffect(() => {
    if (session?.user) {
      if (activeTab === 'images') {
        fetchImages(imagePage)
      }
    }
  }, [session, imagePage])

  useEffect(() => {
    if (session?.user) {
      if (activeTab === 'videos') {
        fetchVideos(videoPage)
      }
    }
  }, [session, videoPage])

  useEffect(() => {
    if (activeTab === 'images' && !images.length) {
      fetchImages(1)
    } else if (activeTab === 'videos' && !videos.length) {
      fetchVideos(1)
    }
  }, [activeTab])

  // Reset state when filters change
  useEffect(() => {
    setImagePage(1)
    setVideoPage(1)
    setImages([])
    setVideos([])
    setFilteredImages([])
    setFilteredVideos([])
    setHasMoreImages(true)
    setHasMoreVideos(true)
    setImageTotalCount(null)
    setVideoTotalCount(null) // Reset total count on filter change
    if (activeTab === 'images') {
      fetchImages(1)
    } else {
      fetchVideos(1)
    }
  }, [filters])

  // Apply filters
  useEffect(() => {
    let filtered = [...images]
    let filteredV = [...videos]

    // Search filter
    if (filters.search) {
      filtered = filtered.filter(img => 
        img.prompt.toLowerCase().includes(filters.search.toLowerCase())
      )
    }

    // Model filter
    if (filters.model !== 'all') {
      filtered = filtered.filter(img => 
        img.generationParams.model === filters.model
      )
    }

    // Aspect ratio filter
    if (filters.aspectRatio !== 'all') {
      filtered = filtered.filter(img => 
        img.generationParams.aspectRatio === filters.aspectRatio
      )
    }

    // Date range filter
    if (filters.dateRange !== 'all') {
      const now = new Date()
      const cutoffDate = new Date()
      
      switch (filters.dateRange) {
        case 'today':
          cutoffDate.setHours(0, 0, 0, 0)
          break
        case 'week':
          cutoffDate.setDate(now.getDate() - 7)
          break
        case 'month':
          cutoffDate.setMonth(now.getMonth() - 1)
          break
      }
      
      filtered = filtered.filter(img => 
        new Date(img.createdAt) >= cutoffDate
      )
    }

    // Sort
    filtered.sort((a, b) => {
      switch (filters.sortBy) {
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        case 'prompt':
          return a.prompt.localeCompare(b.prompt)
        default:
          return 0
      }
    })

    setFilteredImages(filtered)

    // Apply same filters to videos (reuse search, model aspect etc where applicable)
    if (filters.search) {
      filteredV = filteredV.filter(v => v.prompt.toLowerCase().includes(filters.search.toLowerCase()))
    }
    if (filters.model !== 'all') {
      filteredV = filteredV.filter(v => (v.generationParams?.model || '') === filters.model)
    }
    if (filters.aspectRatio !== 'all') {
      filteredV = filteredV.filter(v => v.aspectRatio === filters.aspectRatio)
    }
    if (filters.dateRange !== 'all') {
      const now = new Date()
      const cutoffDate = new Date()
      switch (filters.dateRange) {
        case 'today':
          cutoffDate.setHours(0,0,0,0)
          break
        case 'week':
          cutoffDate.setDate(now.getDate()-7)
          break
        case 'month':
          cutoffDate.setMonth(now.getMonth()-1)
          break
      }
      filteredV = filteredV.filter(v => new Date(v.createdAt) >= cutoffDate)
    }
    filteredV.sort((a,b)=>{
      switch (filters.sortBy) {
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        case 'prompt':
          return a.prompt.localeCompare(b.prompt)
        default:
          return 0
      }
    })
    setFilteredVideos(filteredV)
  }, [images, videos, filters])

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const toggleImageSelection = (imageId: string) => {
    const newSelected = new Set(selectedImages)
    if (newSelected.has(imageId)) {
      newSelected.delete(imageId)
    } else {
      newSelected.add(imageId)
    }
    setSelectedImages(newSelected)
  }

  const handleVideoSelection = (videoId: string) => {
    const newSelected = new Set(selectedVideos);
    if (newSelected.has(videoId)) {
      newSelected.delete(videoId);
    } else {
      newSelected.add(videoId);
    }
    setSelectedVideos(newSelected);
  }

  const selectAllImages = () => {
    if (selectedImages.size === filteredImages.length) {
      setSelectedImages(new Set())
    } else {
      setSelectedImages(new Set(filteredImages.map(img => img.id)))
    }
  }

  const downloadImage = async (image: GeneratedImage) => {
    try {
      const downloadUrl = `/api/download-image?url=${encodeURIComponent(image.imageUrl)}&filename=generated-image-${image.id}.png`
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = `generated-image-${image.id}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } catch (error) {
      console.error('Download failed:', error)
    }
  }

  const downloadSelectedImages = async () => {
    for (const imageId of selectedImages) {
      const image = images.find(img => img.id === imageId)
      if (image) {
        await downloadImage(image)
        // Add delay between downloads to avoid overwhelming the server
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    }
  }

  const copyPrompt = (prompt: string) => {
    if (!prompt) return
    navigator.clipboard
      .writeText(prompt)
      .then(() => {
        toast.success('Prompt copied to clipboard')
      })
      .catch(() => {
        toast.error('Failed to copy prompt')
      })
  }

  const shareImage = async (image: GeneratedImage) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'AI Generated Image',
          text: image.prompt,
          url: image.imageUrl
        })
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          console.error('Image share failed:', error)
        }
      }
    } else {
      navigator.clipboard.writeText(image.imageUrl)
    }
  }

  /**
   * Delete one or more images by ID. Prompts for confirmation, calls API, and updates local state.
   */
  const handleDeleteImages = async (ids: string[]) => {
    if (ids.length === 0) return
    const confirmMsg = ids.length === 1
      ? 'Are you sure you want to delete this image? This action cannot be undone.'
      : `Are you sure you want to delete ${ids.length} images? This action cannot be undone.`

    if (!window.confirm(confirmMsg)) {
      return
    }

    try {
      // Perform deletions in parallel
      await Promise.all(ids.map(id => fetch(`/api/gallery/${id}`, { method: 'DELETE' })))

      // Optimistically remove deleted images from state
      setImages(prev => prev.filter(img => !ids.includes(img.id)))
      setSelectedImages(prev => {
        const next = new Set(prev)
        ids.forEach(id => next.delete(id))
        return next
      })
    } catch (error) {
      console.error('Failed to delete images:', error)
      alert('Failed to delete some images. Please try again.')
    }
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-600">Please log in to view your gallery</h2>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Tabs for Images / Videos */}
      <Tabs
        value={activeTab}
        onValueChange={value =>
          setActiveTab(value as 'images' | 'videos')
        }
        className="mb-4"
      >
        <TabsList>
          <TabsTrigger value="images">
            <ImageIcon className="h-4 w-4 mr-2" />
            Images
          </TabsTrigger>
          <TabsTrigger value="videos">
            <VideoIcon className="h-4 w-4 mr-2" />
            Videos
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {activeTab === 'images' ? 'Image Gallery' : 'Video Gallery'}
        </h1>
        <p className="text-gray-600">
          View and manage all your AI-generated {activeTab==='images'?'images':'videos'}
        </p>
        <div className="flex items-center gap-2 mt-3">
          <Badge variant="secondary" className="flex items-center gap-1">
            {activeTab==='images' ? (
              <>
                <ImageIcon className="h-3 w-3" />
                {imageTotalCount !== null ? (
                  `${imageTotalCount} image${imageTotalCount!==1 ? 's' : ''}`
                ) : (
                  <Loader2 className="h-3 w-3 animate-spin" />
                )}
              </>
            ) : (
              <>
                <VideoIcon className="h-3 w-3" />
                {videoTotalCount !== null ? (
                  `${videoTotalCount} video${videoTotalCount!==1 ? 's' : ''}`
                ) : (
                  <Loader2 className="h-3 w-3 animate-spin" />
                )}
              </>
            )}
          </Badge>
          {selectedImages.size > 0 && activeTab === 'images' && (
            <Badge variant="default">
              {selectedImages.size} selected
            </Badge>
          )}
          {selectedVideos.size > 0 && activeTab === 'videos' && (
            <Badge variant="default">
              {selectedVideos.size} selected
            </Badge>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="mb-6 space-y-4">
        {/* Search and View Controls */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search by prompt..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2"
            >
              <Filter className="h-4 w-4" />
              Filters
            </Button>
            
            <div className="flex items-center border rounded-md">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="rounded-r-none"
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'wide' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('wide')}
                className="-mx-px rounded-none" /* Negative margin to avoid double border */
              >
                <StretchHorizontal className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="rounded-l-none"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <Card>
            <CardContent className="pt-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Model</label>
                  <Select value={filters.model} onValueChange={(value) => handleFilterChange('model', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Models</SelectItem>
                      <SelectItem value="black-forest-labs/FLUX.1-schnell-Free">FLUX.1 Schnell (Free)</SelectItem>
                      <SelectItem value="black-forest-labs/FLUX.1-dev">FLUX.1 Dev</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Aspect Ratio</label>
                  <Select value={filters.aspectRatio} onValueChange={(value) => handleFilterChange('aspectRatio', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Ratios</SelectItem>
                      <SelectItem value="1:1">1:1 (Square)</SelectItem>
                      <SelectItem value="16:9">16:9 (Landscape)</SelectItem>
                      <SelectItem value="9:16">9:16 (Portrait)</SelectItem>
                      <SelectItem value="3:4">3:4</SelectItem>
                      <SelectItem value="4:3">4:3</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Date Range</label>
                  <Select value={filters.dateRange} onValueChange={(value) => handleFilterChange('dateRange', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Time</SelectItem>
                      <SelectItem value="today">Today</SelectItem>
                      <SelectItem value="week">This Week</SelectItem>
                      <SelectItem value="month">This Month</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Sort By</label>
                  <Select value={filters.sortBy} onValueChange={(value) => handleFilterChange('sortBy', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Newest First</SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                      <SelectItem value="prompt">Prompt A-Z</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Bulk Actions */}
        {selectedImages.size > 0 && activeTab === 'images' && (
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Checkbox
                    checked={selectedImages.size === filteredImages.length}
                    onCheckedChange={selectAllImages}
                  />
                  <span className="text-sm font-medium">
                    {selectedImages.size} of {filteredImages.length} selected
                  </span>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={downloadSelectedImages}
                    className="flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Download Selected
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeleteImages(Array.from(selectedImages))}
                    className="flex items-center gap-2"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Selected
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedImages(new Set())}
                  >
                    Clear Selection
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        {selectedVideos.size > 0 && activeTab === 'videos' && (
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Checkbox
                    checked={selectedVideos.size === filteredVideos.length}
                    onCheckedChange={() => {
                      if (selectedVideos.size === filteredVideos.length) {
                        setSelectedVideos(new Set())
                      } else {
                        setSelectedVideos(new Set(filteredVideos.map(v => v.id)))
                      }
                    }}
                  />
                  <span className="text-sm font-medium">
                    {selectedVideos.size} of {filteredVideos.length} selected
                  </span>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={async () => {
                      if (!window.confirm('Remove selected completed or failed videos from your gallery?')) return;
                      const removed = new Set<string>();
                      try {
                        for (const id of selectedVideos) {
                          const response = await fetch(`/api/video/gallery/${encodeURIComponent(id)}`, { method: 'DELETE' });
                          if (!response.ok) throw new Error('Some videos could not be removed');
                          removed.add(id);
                        }
                      } catch (error) { toast.error(error instanceof Error ? error.message : 'Video removal failed'); }
                      finally { setVideos(prev => prev.filter(video => !removed.has(video.id))); setSelectedVideos(new Set()); }
                    }}
                    className="flex items-center gap-2"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Selected
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedVideos(new Set())}
                  >
                    Clear Selection
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="mt-8">
        {/* Content rendering depending on activeTab */}
        {loading && !loadingMore ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : activeTab === 'images' ? (
          filteredImages.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <ImageIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">
                  {images.length === 0
                    ? 'No images generated yet'
                    : 'No images match your filters'}
                </p>
              </div>
            </div>
          ) : (
            <div
              className={
                (viewMode !== 'list')
                  ? `grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 ${viewMode === 'wide' ? 'auto-rows-fr' : ''}`
                  : 'space-y-4'
              }
            >
              {filteredImages.map((image, index) => {
                if (filteredImages.length === index + 1) {
                  return (
                    <Card
                      ref={lastImageElementRef}
                      key={image.id}
                      className={`group ${
                        viewMode === 'list' ? 'p-4' : ''
                      }`}
                    >
                      <CardContent
                        className={viewMode === 'grid' ? 'p-0' : 'p-0'}
                      >
                        {(viewMode !== 'list') ? (
                          // Grid View
                          <div className="relative">
                            <div className="absolute top-2 left-2 z-10">
                              <Checkbox
                                checked={selectedImages.has(image.id)}
                                onCheckedChange={() =>
                                  toggleImageSelection(image.id)
                                }
                                className="bg-white/80 border-white"
                              />
                            </div>

                            <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    className="h-8 w-8 p-0 bg-white/80"
                                  >
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => setSelectedImage(image)}
                                  >
                                    <Eye className="h-4 w-4 mr-2" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => downloadImage(image)}
                                  >
                                    <Download className="h-4 w-4 mr-2" />
                                    Download
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => copyPrompt(image.prompt)}
                                  >
                                    <Copy className="h-4 w-4 mr-2" />
                                    Copy Prompt
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => shareImage(image)}
                                  >
                                    <Share className="h-4 w-4 mr-2" />
                                    Share
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    className="text-red-600 focus:text-red-600"
                                    onClick={() =>
                                      handleDeleteImages([image.id])
                                    }
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>

                            <SmartImage
                              src={image.imageUrl}
                              alt={image.prompt}
                              className={`w-full ${viewMode === 'wide' ? 'aspect-video' : 'aspect-square'} object-cover rounded-lg cursor-pointer`}
                              onClick={() => setSelectedImage(image)}
                            />

                            <div className="p-3">
                              <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                                {image.prompt}
                              </p>
                              <div className="flex items-center justify-between text-xs text-gray-500">
                                <span>
                                  {new Date(
                                    image.createdAt
                                  ).toLocaleDateString()}
                                </span>
                                <Badge
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {image.generationParams.aspectRatio}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        ) : (
                          // List View
                          <div className="flex gap-4 p-4 items-center">
                            <div className="flex-shrink-0">
                              <Checkbox
                                checked={selectedImages.has(image.id)}
                                onCheckedChange={() =>
                                  toggleImageSelection(image.id)
                                }
                              />
                            </div>

                            <SmartImage
                              src={image.imageUrl}
                              alt={image.prompt}
                              className="w-20 h-20 object-cover rounded-lg cursor-pointer flex-shrink-0"
                              onClick={() => setSelectedImage(image)}
                            />

                            <div className="flex-1 min-w-0">
                              <h3 className="font-medium text-gray-900 mb-1 line-clamp-1">
                                {image.prompt}
                              </h3>
                              <div className="flex items-center gap-2 mb-2">
                                <Badge
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {image.generationParams.model
                                    .split('/')
                                    .pop()}
                                </Badge>
                                <Badge
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {image.generationParams.aspectRatio}
                                </Badge>
                                <span className="text-xs text-gray-500">
                                  {image.generationParams.steps} steps
                                </span>
                              </div>
                              <p className="text-sm text-gray-500">
                                {new Date(
                                  image.createdAt
                                ).toLocaleDateString()}{' '}
                                • {image.creditsUsed} credit
                                {image.creditsUsed !== 1 ? 's' : ''}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedImage(image)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                } else {
                  return (
                    <Card
                      key={image.id}
                      className={`group ${
                        viewMode === 'list' ? 'p-4' : ''
                      }`}
                    >
                      <CardContent
                        className={viewMode === 'grid' ? 'p-0' : 'p-0'}
                      >
                        {(viewMode !== 'list') ? (
                          // Grid View
                          <div className="relative">
                            <div className="absolute top-2 left-2 z-10">
                              <Checkbox
                                checked={selectedImages.has(image.id)}
                                onCheckedChange={() =>
                                  toggleImageSelection(image.id)
                                }
                                className="bg-white/80 border-white"
                              />
                            </div>

                            <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    className="h-8 w-8 p-0 bg-white/80"
                                  >
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => setSelectedImage(image)}
                                  >
                                    <Eye className="h-4 w-4 mr-2" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => downloadImage(image)}
                                  >
                                    <Download className="h-4 w-4 mr-2" />
                                    Download
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => copyPrompt(image.prompt)}
                                  >
                                    <Copy className="h-4 w-4 mr-2" />
                                    Copy Prompt
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => shareImage(image)}
                                  >
                                    <Share className="h-4 w-4 mr-2" />
                                    Share
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    className="text-red-600 focus:text-red-600"
                                    onClick={() =>
                                      handleDeleteImages([image.id])
                                    }
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>

                            <SmartImage
                              src={image.imageUrl}
                              alt={image.prompt}
                              className={`w-full ${viewMode === 'wide' ? 'aspect-video' : 'aspect-square'} object-cover rounded-lg cursor-pointer`}
                              onClick={() => setSelectedImage(image)}
                            />

                            <div className="p-3">
                              <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                                {image.prompt}
                              </p>
                              <div className="flex items-center justify-between text-xs text-gray-500">
                                <span>
                                  {new Date(
                                    image.createdAt
                                  ).toLocaleDateString()}
                                </span>
                                <Badge
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {image.generationParams.aspectRatio}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        ) : (
                          // List View
                          <div className="flex gap-4 p-4 items-center">
                            <div className="flex-shrink-0">
                              <Checkbox
                                checked={selectedImages.has(image.id)}
                                onCheckedChange={() =>
                                  toggleImageSelection(image.id)
                                }
                              />
                            </div>

                            <SmartImage
                              src={image.imageUrl}
                              alt={image.prompt}
                              className="w-20 h-20 object-cover rounded-lg cursor-pointer flex-shrink-0"
                              onClick={() => setSelectedImage(image)}
                            />

                            <div className="flex-1 min-w-0">
                              <h3 className="font-medium text-gray-900 mb-1 line-clamp-1">
                                {image.prompt}
                              </h3>
                              <div className="flex items-center gap-2 mb-2">
                                <Badge
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {image.generationParams.model
                                    .split('/')
                                    .pop()}
                                </Badge>
                                <Badge
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {image.generationParams.aspectRatio}
                                </Badge>
                                <span className="text-xs text-gray-500">
                                  {image.generationParams.steps} steps
                                </span>
                              </div>
                              <p className="text-sm text-gray-500">
                                {new Date(
                                  image.createdAt
                                ).toLocaleDateString()}{' '}
                                • {image.creditsUsed} credit
                                {image.creditsUsed !== 1 ? 's' : ''}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedImage(image)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                }
              })}
            </div>
          )
        ) : loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <VideoIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {videos.length === 0
                  ? 'No videos generated yet'
                  : 'No videos match your filters'}
              </p>
            </div>
          </div>
        ) : (
          <div className={viewMode !== 'list' ? 'grid grid-cols-2 md:grid-cols-4 gap-4' : 'space-y-4'}>
            {filteredVideos.map((video, index) => {
              // Attach the IntersectionObserver ref to the last element to trigger pagination
              if (filteredVideos.length === index + 1) {
                return (
                  <div ref={lastVideoElementRef} key={video.id}>
                    <VideoGalleryCard
                      viewMode={viewMode}
                      video={video}
                      isSelected={selectedVideos.has(video.id)}
                      onSelectionChange={handleVideoSelection}
                      onViewDetails={setSelectedVideo}
                      onDelete={(id) => alert(`TODO: Delete video ${id}`)}
                      copyPrompt={copyPrompt}
                    />
                  </div>
                )
              }
              return (
                <VideoGalleryCard
                  viewMode={viewMode}
                  key={video.id}
                  video={video}
                  isSelected={selectedVideos.has(video.id)}
                  onSelectionChange={handleVideoSelection}
                  onViewDetails={setSelectedVideo}
                  onDelete={(id) => alert(`TODO: Delete video ${id}`)}
                  copyPrompt={copyPrompt}
                />
              )
            })}
          </div>
        )}
        {loadingMore && (
          <div className="text-center py-4">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-gray-500" />
          </div>
        )}

        {/* Image Details Modal */}
        <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            {selectedImage && (
              <>
                <DialogHeader>
                  <DialogTitle>Image Details</DialogTitle>
                </DialogHeader>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <SmartImage
                      src={selectedImage.imageUrl}
                      alt={selectedImage.prompt}
                      className="w-full rounded-lg shadow-lg"
                    />
                    <div className="mt-4">
                      <h3 className="font-medium text-gray-900 mb-2">Prompt</h3>
                      <p className="text-gray-600 bg-gray-50 p-3 rounded-lg text-[13px]">
                        {selectedImage.prompt}
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-medium text-gray-900 mb-2">Generation Parameters</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Model:</span>
                          <span>{selectedImage.generationParams.model.split('/').pop()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Aspect Ratio:</span>
                          <span>{selectedImage.generationParams.aspectRatio}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Steps:</span>
                          <span>{selectedImage.generationParams.steps}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Seed:</span>
                          <span>{selectedImage.generationParams.seed ?? 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Style:</span>
                          <span className="capitalize">{selectedImage.generationParams.style}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="font-medium text-gray-900 mb-2">Enhanced Metadata</h3>
                      <div className="space-y-2 text-sm">
                        {selectedImage.width && selectedImage.height && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Dimensions:</span>
                            <span>{selectedImage.width} × {selectedImage.height} px</span>
                          </div>
                        )}
                        {selectedImage.fileSize && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">File Size:</span>
                            <span>{(selectedImage.fileSize / 1024 / 1024).toFixed(2)} MB</span>
                          </div>
                        )}
                        {selectedImage.generationDuration && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Generation Time:</span>
                            <span>{(selectedImage.generationDuration / 1000).toFixed(1)}s</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-gray-600">Created:</span>
                          <span>{new Date(selectedImage.createdAt).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Credits Used:</span>
                          <span>{selectedImage.creditsUsed}</span>
                        </div>
                        {selectedImage.originalTempUrl && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Original URL:</span>
                            <span className="text-xs text-blue-600 truncate max-w-32" title={selectedImage.originalTempUrl}>
                              {selectedImage.originalTempUrl.split('/').pop()}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2 pt-4">
                      <Button
                        onClick={() => downloadImage(selectedImage)}
                        className="flex-1"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => copyPrompt(selectedImage.prompt)}
                      >
                        <Copy className="h-4 w-4 mr-2" />
                        Copy Prompt
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => shareImage(selectedImage)}
                      >
                        <Share className="h-4 w-4 mr-2" />
                        Share
                      </Button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Video Details Modal */}
        <Dialog open={!!selectedVideo} onOpenChange={() => setSelectedVideo(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            {selectedVideo && (
              <>
                <DialogHeader>
                  <DialogTitle>Video Details</DialogTitle>
                </DialogHeader>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <video
                      src={selectedVideo.videoUrl}
                      poster={selectedVideo.thumbnailUrl || ''}
                      className="w-full rounded-lg shadow-lg"
                      controls
                    />
                    <div className="mt-4">
                      <h3 className="font-medium text-gray-900 mb-2">Prompt</h3>
                      <p className="text-gray-600 bg-gray-50 p-3 rounded-lg text-[13px]">
                        {selectedVideo.prompt}
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    
                    <div>
                      <h3 className="font-medium text-gray-900 mb-2">Generation Parameters</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Model:</span>
                          <span>{selectedVideo.generationParams?.model || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Aspect Ratio:</span>
                          <span>{selectedVideo.aspectRatio}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Duration:</span>
                          <span>{selectedVideo.duration}s</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">FPS:</span>
                          <span>{selectedVideo.fps}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Seed:</span>
                          <span>{selectedVideo.generationParams?.seed ?? 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Style:</span>
                          <span className="capitalize">{selectedVideo.generationParams?.style || 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="font-medium text-gray-900 mb-2">Enhanced Metadata</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Created:</span>
                          <span>{new Date(selectedVideo.createdAt).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Credits Used:</span>
                          <span>{selectedVideo.creditsUsed}</span>
                        </div>
                        {selectedVideo.originalTempUrl && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Original URL:</span>
                            <span className="text-xs text-blue-600 truncate max-w-32" title={selectedVideo.originalTempUrl}>
                              {selectedVideo.originalTempUrl.split('/').pop()}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2 pt-4">
                      <Button
                        onClick={() => {
                          const a = document.createElement('a');
                          a.href = selectedVideo.videoUrl;
                          a.download = `generated-video-${selectedVideo.id}.mp4`;
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                        }}
                        className="flex-1"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => copyPrompt(selectedVideo.prompt)}
                      >
                        <Copy className="h-4 w-4 mr-2" />
                        Copy Prompt
                      </Button>
                      <Button
                        variant="outline"
                        onClick={async () => {
                          if (navigator.share) {
                            try {
                              await navigator.share({
                                title: 'AI Generated Video',
                                text: selectedVideo.prompt,
                                url: selectedVideo.videoUrl
                              });
                            } catch (error: any) {
                              if (error.name !== 'AbortError') {
                                console.error('Video share failed:', error)
                              }
                            }
                          } else {
                            navigator.clipboard.writeText(selectedVideo.videoUrl)
                          }
                        }}
                      >
                        <Share className="h-4 w-4 mr-2" />
                        Share
                      </Button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
} 