import React, { useState } from 'react';
import { useAuth } from '../auth/AuthContext';

export default function ReviewSection() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([
    {
      id: 1,
      studentName: "Rahul Sharma",
      college: "MIT College of Engineering",
      rating: 5,
      comment: "Excellent faculty and infrastructure. Highly recommended for engineering aspirants.",
      date: "2024-01-15",
      status: "approved"
    },
    {
      id: 2,
      studentName: "Priya Patel",
      college: "COEP College",
      rating: 4,
      comment: "Great placement opportunities and good learning environment.",
      date: "2024-01-10",
      status: "approved"
    }
  ]);
  
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newReview, setNewReview] = useState({
    college: '',
    rating: 5,
    comment: ''
  });

  const handleSubmitReview = (e) => {
    e.preventDefault();
    if (!user) {
      alert('Please login to submit a review');
      return;
    }
    
    const review = {
      id: Date.now(),
      studentName: user.email,
      college: newReview.college,
      rating: newReview.rating,
      comment: newReview.comment,
      date: new Date().toISOString().split('T')[0],
      status: 'pending'
    };
    
    setReviews([review, ...reviews]);
    setNewReview({ college: '', rating: 5, comment: '' });
    setShowReviewForm(false);
    alert('Review submitted successfully! It will be visible after admin approval.');
  };

  const getStatusBadge = (status) => {
    const badges = {
      approved: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      rejected: 'bg-red-100 text-red-800'
    };
    return badges[status] || badges.pending;
  };

  const getRatingStars = (rating) => {
    return '⭐'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  return (
    <section className="py-20 bg-gradient-to-br from-gray-50 to-blue-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            Student Reviews
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Read authentic reviews from students and share your own experience to help others make informed decisions
          </p>
        </div>

        {/* Submit Review Button */}
        <div className="text-center mb-12">
          <button
            onClick={() => setShowReviewForm(!showReviewForm)}
            className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            {showReviewForm ? 'Cancel Review' : 'Submit Your Review'}
          </button>
        </div>

        {/* Review Form */}
        {showReviewForm && (
          <div className="max-w-2xl mx-auto mb-12">
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">Share Your Experience</h3>
              
              <form onSubmit={handleSubmitReview} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    College Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newReview.college}
                    onChange={(e) => setNewReview({...newReview, college: e.target.value})}
                    placeholder="Enter college name"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rating *
                  </label>
                  <div className="flex items-center space-x-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewReview({...newReview, rating: star})}
                        className={`text-2xl transition-all duration-200 ${
                          star <= newReview.rating ? 'text-yellow-400' : 'text-gray-300'
                        }`}
                      >
                        ⭐
                      </button>
                    ))}
                    <span className="ml-3 text-sm text-gray-600">
                      {newReview.rating} out of 5
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Review *
                  </label>
                  <textarea
                    required
                    value={newReview.comment}
                    onChange={(e) => setNewReview({...newReview, comment: e.target.value})}
                    placeholder="Share your experience with this college..."
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 resize-none"
                  />
                </div>

                <div className="text-center">
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-green-600 to-teal-600 text-white font-semibold rounded-xl hover:from-green-700 hover:to-teal-700 transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl"
                  >
                    Submit Review
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {reviews.map((review) => (
            <div
              key={review.id}
              className="bg-white rounded-3xl shadow-lg border border-gray-100 p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
            >
              {/* Review Header */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h4 className="font-semibold text-gray-900">{review.studentName}</h4>
                  <p className="text-sm text-gray-600">{review.college}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(review.status)}`}>
                  {review.status.charAt(0).toUpperCase() + review.status.slice(1)}
                </span>
              </div>

              {/* Rating */}
              <div className="mb-4">
                <div className="text-lg mb-1">{getRatingStars(review.rating)}</div>
                <p className="text-sm text-gray-600">{review.rating} out of 5 stars</p>
              </div>

              {/* Comment */}
              <p className="text-gray-700 mb-4 leading-relaxed">
                "{review.comment}"
              </p>

              {/* Footer */}
              <div className="flex items-center justify-between text-sm text-gray-500">
                <span>{review.date}</span>
                {review.status === 'pending' && (
                  <span className="text-yellow-600">⏳ Awaiting Approval</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* CTA Section */}
        <div className="text-center mt-16">
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-3xl p-8 border border-blue-100 shadow-lg">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              Help Other Students Make Better Decisions
            </h3>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              Your honest review can help thousands of students choose the right college. 
              Share your experience and contribute to our community!
            </p>
            <button
              onClick={() => setShowReviewForm(true)}
              className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Write a Review
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
