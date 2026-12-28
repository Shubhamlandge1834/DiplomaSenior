import admin from 'firebase-admin';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class FirestoreAdapter {
  constructor(firestore) {
    this.fs = firestore;
  }

  async get(sql, params = []) {
    if (!Array.isArray(params)) {
      params = params !== undefined && params !== null ? [params] : [];
    }
    const cleanSql = sql.replace(/\s+/g, ' ').trim();
    const cleanSqlLower = cleanSql.toLowerCase();

    try {
      if (cleanSqlLower.includes('from users')) {
        const coll = this.fs.collection('users');
        if (cleanSqlLower.includes('where email = ?') || cleanSqlLower.includes('where lower(email) = ?')) {
          const targetEmail = String(params[0] || '').toLowerCase();
          const snap = await coll.where('email', '==', targetEmail).get();
          if (snap.empty) return null;
          return { id: snap.docs[0].id, ...snap.docs[0].data() };
        }
        if (cleanSqlLower.includes('where mobile = ?')) {
          const snap = await coll.where('mobile', '==', params[0]).get();
          if (snap.empty) return null;
          return { id: snap.docs[0].id, ...snap.docs[0].data() };
        }
        if (cleanSqlLower.includes('where referral_code = ?')) {
          const snap = await coll.where('referral_code', '==', params[0]).get();
          if (snap.empty) return null;
          return { id: snap.docs[0].id, ...snap.docs[0].data() };
        }
        if (cleanSqlLower.includes('where id = ?')) {
          const doc = await coll.doc(String(params[0])).get();
          if (!doc.exists) return null;
          const data = { id: doc.id, ...doc.data() };
          if (cleanSqlLower.includes("role = 'admin'") && data.role !== 'admin') {
            return null;
          }
          return data;
        }
      }

      if (cleanSqlLower.includes('from daily_chat_counts')) {
        const coll = this.fs.collection('daily_chat_counts');
        if (cleanSqlLower.includes('where user_id = ? and date = ?')) {
          const docId = `${params[0]}_${params[1]}`;
          const doc = await coll.doc(docId).get();
          if (doc.exists) return { id: doc.id, ...doc.data() };
          const snap = await coll
            .where('user_id', '==', String(params[0]))
            .where('date', '==', String(params[1]))
            .get();
          if (snap.empty) return null;
          return { id: snap.docs[0].id, ...snap.docs[0].data() };
        }
      }

      if (cleanSqlLower.includes('from option_form_counts')) {
        const coll = this.fs.collection('option_form_counts');
        if (cleanSqlLower.includes('where user_id = ? and date = ?')) {
          const docId = `${params[0]}_${params[1]}`;
          const doc = await coll.doc(docId).get();
          if (doc.exists) return { id: doc.id, ...doc.data() };
          const snap = await coll.where('user_id', '==', String(params[0])).where('date', '==', String(params[1])).get();
          if (snap.empty) return null;
          return { id: snap.docs[0].id, ...snap.docs[0].data() };
        }
        if (cleanSqlLower.includes('where user_id = ?')) {
          const userId = String(params[0]);
          const doc = await coll.doc(userId).get();
          if (doc.exists) {
            return { id: doc.id, ...doc.data() };
          }
          const snap = await coll.where('user_id', '==', userId).get();
          if (snap.empty) return null;
          return { id: snap.docs[0].id, ...snap.docs[0].data() };
        }
      }

      if (cleanSqlLower.includes('from user_coins')) {
        const coll = this.fs.collection('user_coins');
        if (cleanSqlLower.includes('where user_id = ?')) {
          const userId = String(params[0]);
          const doc = await coll.doc(userId).get();
          if (doc.exists) {
            return { id: doc.id, ...doc.data() };
          }
          const snap = await coll.where('user_id', '==', userId).get();
          if (snap.empty) return null;
          return { id: snap.docs[0].id, ...snap.docs[0].data() };
        }
      }

      if (cleanSqlLower.includes('from email_otps')) {
        const coll = this.fs.collection('email_otps');
        if (cleanSqlLower.includes('where email = ?')) {
          const snap = await coll.where('email', '==', params[0]).get();
          if (snap.empty) return null;
          return { id: snap.docs[0].id, ...snap.docs[0].data() };
        }
      }

      if (cleanSqlLower.includes('from profiles')) {
        const coll = this.fs.collection('profiles');
        if (cleanSqlLower.includes('where user_id = ?')) {
          const snap = await coll.where('user_id', '==', String(params[0])).get();
          if (snap.empty) return null;
          return { id: snap.docs[0].id, ...snap.docs[0].data() };
        }
      }

      if (cleanSqlLower.includes('from password_resets')) {
        const coll = this.fs.collection('password_resets');
        if (cleanSqlLower.includes('where token = ?')) {
          const snap = await coll.where('token', '==', params[0]).get();
          if (snap.empty) return null;
          return { id: snap.docs[0].id, ...snap.docs[0].data() };
        }
      }

      if (cleanSqlLower.includes('from chat_sessions')) {
        const coll = this.fs.collection('chat_sessions');
        if (cleanSqlLower.includes('where id = ?')) {
          const doc = await coll.doc(String(params[0])).get();
          if (!doc.exists) return null;
          const data = doc.data();
          if (params.length > 1 && String(data.user_id) !== String(params[1])) {
            return null;
          }
          return { id: doc.id, ...data };
        }
      }

      if (cleanSqlLower.includes('from referral_rewards')) {
        const coll = this.fs.collection('referral_rewards');
        if (cleanSqlLower.includes('where referrer_id = ?')) {
          const snap = await coll.where('referrer_id', '==', String(params[0])).get();
          let count = snap.size;
          let rewardPoints = 0;
          snap.forEach(doc => {
            rewardPoints += (doc.data().reward_points || 0);
          });
          return { count, referredCount: count, rewardPoints };
        }
      }

      throw new Error(`Unsupported SQL SELECT query in get(): ${sql}`);
    } catch (error) {
      console.error(`Firestore get() error for SQL "${sql}":`, error);
      throw error;
    }
  }

  async run(sql, params = []) {
    if (!Array.isArray(params)) {
      params = params !== undefined && params !== null ? [params] : [];
    }
    const cleanSql = sql.replace(/\s+/g, ' ').trim();
    const cleanSqlLower = cleanSql.toLowerCase();

    try {
      if (cleanSqlLower.startsWith('insert')) {
        if (cleanSqlLower.includes('into users')) {
          const ref = this.fs.collection('users').doc();
          const columnsMatch = cleanSqlLower.match(/\(([^)]+)\)/);
          let columns = [];
          if (columnsMatch) {
            columns = columnsMatch[1].split(',').map(c => c.trim());
          }

          const data = {
            role: 'user',
            referred_by: null,
            referral_code: null,
            created_at: new Date().toISOString()
          };

          columns.forEach((col, idx) => {
            const val = params[idx];
            if (col === 'email') data.email = val;
            else if (col === 'password_hash') data.password_hash = val;
            else if (col === 'full_name') data.full_name = val;
            else if (col === 'mobile') data.mobile = val;
            else if (col === 'referred_by') data.referred_by = val || null;
            else if (col === 'referral_code') data.referral_code = val || null;
            else if (col === 'role') data.role = val || 'user';
          });

          // Fallback if parsing failed
          if (columns.length === 0) {
            data.email = params[0];
            data.password_hash = params[1];
            data.full_name = params[2];
            data.mobile = params[3];
            if (params.length === 5) {
              if (params[4] === 'admin' || params[4] === 'user' || params[4] === 'premium') {
                data.role = params[4];
              } else {
                data.referred_by = params[4] || null;
              }
            } else if (params.length === 6) {
              data.referred_by = params[4] || null;
              data.role = params[5] || 'user';
            }
          }

          await ref.set(data);
          return { lastID: ref.id, changes: 1 };
        }

        if (cleanSqlLower.includes('into user_coins')) {
          const userId = String(params[0]);
          const ref = this.fs.collection('user_coins').doc(userId);
          await ref.set({
            user_id: userId,
            coins: params[1] || 0,
            updated_at: new Date().toISOString()
          });
          return { lastID: userId, changes: 1 };
        }

        if (cleanSqlLower.includes('into coin_transactions')) {
          const ref = this.fs.collection('coin_transactions').doc();
          await ref.set({
            user_id: String(params[0]),
            amount: params[1],
            type: params[2],
            description: params[3] || '',
            created_at: new Date().toISOString()
          });
          return { lastID: ref.id, changes: 1 };
        }

        if (cleanSqlLower.includes('into email_otps')) {
          const ref = this.fs.collection('email_otps').doc(params[0]);
          await ref.set({
            email: params[0],
            otp: params[1],
            expires_at: params[2],
            created_at: new Date().toISOString()
          });
          return { lastID: params[0], changes: 1 };
        }

        if (cleanSqlLower.includes('into referral_rewards')) {
          const docId = `${params[0]}_${params[1]}`;
          const ref = this.fs.collection('referral_rewards').doc(docId);
          await ref.set({
            referrer_id: String(params[0]),
            referred_user_id: String(params[1]),
            reward_points: params[2] || 1,
            created_at: new Date().toISOString()
          });
          return { lastID: docId, changes: 1 };
        }

        if (cleanSqlLower.includes('into profiles')) {
          const docId = String(params[0]);
          const ref = this.fs.collection('profiles').doc(docId);
          await ref.set({
            user_id: docId,
            diploma_college: params[1],
            diploma_status: params[2],
            passing_year: params[3],
            dob: params[4],
            total_marks: params[5],
            obtained_marks: params[6],
            percentage: params[7],
            category: params[8],
            gender: params[9],
            updated_at: new Date().toISOString()
          });
          return { lastID: docId, changes: 1 };
        }

        if (cleanSqlLower.includes('into password_resets')) {
          const ref = this.fs.collection('password_resets').doc();
          await ref.set({
            user_id: String(params[0]),
            token: params[1],
            expires_at: params[2],
            created_at: new Date().toISOString()
          });
          return { lastID: ref.id, changes: 1 };
        }

        if (cleanSqlLower.includes('into payments')) {
          const ref = this.fs.collection('payments').doc();
          await ref.set({
            user_id: String(params[0]),
            plan_name: params[1],
            amount: params[2],
            currency: params[3] || 'INR',
            razorpay_order_id: params[4] || null,
            razorpay_payment_id: params[5] || null,
            payment_method: params[6] || 'razorpay',
            status: 'completed',
            created_at: new Date().toISOString()
          });
          return { lastID: ref.id, changes: 1 };
        }

        if (cleanSqlLower.includes('into daily_chat_counts')) {
          const docId = `${params[0]}_${params[1]}`;
          const ref = this.fs.collection('daily_chat_counts').doc(docId);
          await ref.set({
            user_id: String(params[0]),
            date: String(params[1]),
            count: params[2] || 0,
            updated_at: new Date().toISOString()
          }, { merge: true });
          return { lastID: docId, changes: 1 };
        }

        if (cleanSqlLower.includes('into option_form_counts')) {
          const docId = `${params[0]}_${params[1]}`;
          const ref = this.fs.collection('option_form_counts').doc(docId);
          await ref.set({
            user_id: String(params[0]),
            date: String(params[1]),
            generation_count: params[2] || 0,
            download_count: params[3] || 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }, { merge: true });
          return { lastID: docId, changes: 1 };
        }

        if (cleanSqlLower.includes('into announcements')) {
          const ref = this.fs.collection('announcements').doc();
          await ref.set({
            title: params[0] || '',
            message: params[1] || '',
            link_url: params[2] || '',
            link_label: params[3] || '',
            badge_text: params[4] || 'IMPORTANT',
            is_active: params[5] !== undefined ? Number(params[5]) : 1,
            created_at: new Date().toISOString()
          });
          return { lastID: ref.id, changes: 1 };
        }

        if (cleanSqlLower.includes('into chat_sessions')) {
          const ref = this.fs.collection('chat_sessions').doc();
          await ref.set({
            user_id: String(params[0]),
            title: params[1],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
          return { lastID: ref.id, changes: 1 };
        }

        if (cleanSqlLower.includes('into chat_messages')) {
          const ref = this.fs.collection('chat_messages').doc();
          await ref.set({
            session_id: String(params[0]),
            user_id: String(params[1]),
            role: params[2],
            content: params[3],
            created_at: new Date().toISOString()
          });
          return { lastID: ref.id, changes: 1 };
        }
      }

      if (cleanSqlLower.startsWith('update')) {
        if (cleanSqlLower.includes('chat_sessions')) {
          const sessionId = String(params[params.length - 1]);
          await this.fs.collection('chat_sessions').doc(sessionId).set({
            updated_at: new Date().toISOString()
          }, { merge: true });
          return { changes: 1 };
        }

        if (cleanSqlLower.includes('daily_chat_counts')) {
          if (cleanSqlLower.includes('set count = ?')) {
            const countVal = params[0];
            const userId = String(params[1]);
            const dateVal = String(params[2]);
            const docId = `${userId}_${dateVal}`;
            await this.fs.collection('daily_chat_counts').doc(docId).set({
              user_id: userId,
              date: dateVal,
              count: countVal,
              updated_at: new Date().toISOString()
            }, { merge: true });
            return { changes: 1 };
          }
        }

        if (cleanSqlLower.includes('option_form_counts')) {
          const userId = String(params[1]);
          const dateVal = String(params[2] || '');
          const docId = dateVal ? `${userId}_${dateVal}` : userId;
          const ref = this.fs.collection('option_form_counts').doc(docId);
          if (cleanSqlLower.includes('set generation_count = ?')) {
            await ref.set({
              user_id: userId,
              date: dateVal,
              generation_count: params[0],
              updated_at: new Date().toISOString()
            }, { merge: true });
            return { changes: 1 };
          }
          if (cleanSqlLower.includes('set download_count = ?')) {
            await ref.set({
              user_id: userId,
              date: dateVal,
              download_count: params[0],
              updated_at: new Date().toISOString()
            }, { merge: true });
            return { changes: 1 };
          }
        }

        if (cleanSqlLower.includes('announcements')) {
          const id = String(params[params.length - 1]);
          if (cleanSqlLower.includes('set is_active = ?')) {
            await this.fs.collection('announcements').doc(id).update({
              is_active: Number(params[0])
            });
            return { changes: 1 };
          } else {
            await this.fs.collection('announcements').doc(id).update({
              title: params[0],
              message: params[1],
              link_url: params[2],
              link_label: params[3],
              badge_text: params[4],
              is_active: Number(params[5]),
              updated_at: new Date().toISOString()
            });
            return { changes: 1 };
          }
        }

        if (cleanSqlLower.includes('user_coins')) {
          const userId = String(params[1]);
          const ref = this.fs.collection('user_coins').doc(userId);
          const doc = await ref.get();
          if (doc.exists) {
            await ref.update({
              coins: params[0],
              updated_at: new Date().toISOString()
            });
            return { changes: 1 };
          } else {
            const snap = await this.fs.collection('user_coins').where('user_id', '==', userId).get();
            if (!snap.empty) {
              await snap.docs[0].ref.update({
                coins: params[0],
                updated_at: new Date().toISOString()
              });
              return { changes: 1 };
            } else {
              await ref.set({
                user_id: userId,
                coins: params[0],
                updated_at: new Date().toISOString()
              });
              return { changes: 1 };
            }
          }
        }

        if (cleanSqlLower.includes('users')) {
          if (cleanSqlLower.includes('set referral_code = ?')) {
            await this.fs.collection('users').doc(String(params[1])).update({
              referral_code: params[0]
            });
            return { changes: 1 };
          }
          if (cleanSqlLower.includes('set password_hash = ?')) {
            await this.fs.collection('users').doc(String(params[1])).update({
              password_hash: params[0]
            });
            return { changes: 1 };
          }
          if (cleanSqlLower.includes('set session_id = ?')) {
            await this.fs.collection('users').doc(String(params[1])).update({
              session_id: params[0] || null
            });
            return { changes: 1 };
          }
          if (cleanSqlLower.includes("set role = ?")) {
            await this.fs.collection('users').doc(String(params[1])).update({
              role: params[0]
            });
            return { changes: 1 };
          }
          if (cleanSqlLower.includes("set role = 'premium'")) {
            await this.fs.collection('users').doc(String(params[0])).update({
              role: 'premium'
            });
            return { changes: 1 };
          }
        }

        if (cleanSqlLower.includes('profiles')) {
          const userId = String(params[10] !== undefined ? params[10] : params[9]);
          await this.fs.collection('profiles').doc(userId).update({
            diploma_college: params[0],
            diploma_status: params[1],
            passing_year: params[2],
            dob: params[3],
            total_marks: params[4],
            obtained_marks: params[5],
            percentage: params[6],
            category: params[7],
            gender: params[8],
            updated_at: new Date().toISOString()
          });
          return { changes: 1 };
        }
      }

      if (cleanSqlLower.startsWith('delete')) {
        if (cleanSqlLower.includes('announcements')) {
          const annId = String(params[0]);
          await this.fs.collection('announcements').doc(annId).delete();
          return { changes: 1 };
        }
        if (cleanSqlLower.includes('email_otps')) {
          await this.fs.collection('email_otps').doc(params[0]).delete();
          return { changes: 1 };
        }
        if (cleanSqlLower.includes('password_resets')) {
          if (cleanSqlLower.includes('where token = ?')) {
            const snap = await this.fs.collection('password_resets').where('token', '==', params[0]).get();
            for (const doc of snap.docs) {
              await doc.ref.delete();
            }
            return { changes: snap.size };
          }
          if (cleanSqlLower.includes('where user_id = ?')) {
            const snap = await this.fs.collection('password_resets').where('user_id', '==', String(params[0])).get();
            for (const doc of snap.docs) {
              await doc.ref.delete();
            }
            return { changes: snap.size };
          }
        }
        if (cleanSqlLower.includes('profiles')) {
          await this.fs.collection('profiles').doc(String(params[0])).delete();
          return { changes: 1 };
        }
        if (cleanSqlLower.includes('user_coins')) {
          const snap = await this.fs.collection('user_coins').where('user_id', '==', String(params[0])).get();
          for (const doc of snap.docs) {
            await doc.ref.delete();
          }
          return { changes: snap.size };
        }
        if (cleanSqlLower.includes('coin_transactions')) {
          const snap = await this.fs.collection('coin_transactions').where('user_id', '==', String(params[0])).get();
          for (const doc of snap.docs) {
            await doc.ref.delete();
          }
          return { changes: snap.size };
        }
        if (cleanSqlLower.includes('payments')) {
          const snap = await this.fs.collection('payments').where('user_id', '==', String(params[0])).get();
          for (const doc of snap.docs) {
            await doc.ref.delete();
          }
          return { changes: snap.size };
        }
        if (cleanSqlLower.includes('referral_rewards')) {
          const p0 = String(params[0]);
          const p1 = String(params[1]);
          const snap1 = await this.fs.collection('referral_rewards').where('referrer_id', '==', p0).get();
          const snap2 = await this.fs.collection('referral_rewards').where('referred_user_id', '==', p1).get();
          let deleted = 0;
          for (const doc of [...snap1.docs, ...snap2.docs]) {
            await doc.ref.delete();
            deleted++;
          }
          return { changes: deleted };
        }
        if (cleanSqlLower.includes('users')) {
          await this.fs.collection('users').doc(String(params[0])).delete();
          return { changes: 1 };
        }
        if (cleanSqlLower.includes('chat_messages')) {
          if (cleanSqlLower.includes('where session_id = ?')) {
            const snap = await this.fs.collection('chat_messages').where('session_id', '==', String(params[0])).get();
            for (const doc of snap.docs) await doc.ref.delete();
            return { changes: snap.size };
          }
          if (cleanSqlLower.includes('where user_id = ?')) {
            const snap = await this.fs.collection('chat_messages').where('user_id', '==', String(params[0])).get();
            for (const doc of snap.docs) await doc.ref.delete();
            return { changes: snap.size };
          }
        }
        if (cleanSqlLower.includes('chat_sessions')) {
          if (cleanSqlLower.includes('where id = ?')) {
            await this.fs.collection('chat_sessions').doc(String(params[0])).delete();
            return { changes: 1 };
          }
          if (cleanSqlLower.includes('where user_id = ?')) {
            const snap = await this.fs.collection('chat_sessions').where('user_id', '==', String(params[0])).get();
            for (const doc of snap.docs) await doc.ref.delete();
            return { changes: snap.size };
          }
        }
        if (cleanSqlLower.includes('announcements')) {
          await this.fs.collection('announcements').doc(String(params[0])).delete();
          return { changes: 1 };
        }
      }

      throw new Error(`Unsupported SQL WRITE query in run(): ${sql}`);
    } catch (error) {
      console.error(`Firestore run() error for SQL "${sql}":`, error);
      throw error;
    }
  }

  async all(sql, params = []) {
    if (!Array.isArray(params)) {
      params = params !== undefined && params !== null ? [params] : [];
    }
    const cleanSql = sql.replace(/\s+/g, ' ').trim();
    const cleanSqlLower = cleanSql.toLowerCase();

    try {
      if (cleanSqlLower.includes('from referral_rewards rr') && cleanSqlLower.includes('join users u')) {
        const snap = await this.fs.collection('referral_rewards')
          .where('referrer_id', '==', String(params[0]))
          .get();
 
        const results = [];
        for (const doc of snap.docs) {
          const rrData = doc.data();
          const userDoc = await this.fs.collection('users').doc(rrData.referred_user_id).get();
          if (userDoc.exists) {
            results.push({
              email: userDoc.data().email,
              created_at: rrData.created_at
            });
          }
        }
        results.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        return results.slice(0, 10);
      }
 
      if (cleanSqlLower.includes('from payments p') && cleanSqlLower.includes('left join users u')) {
        let snap;
        if (cleanSqlLower.includes('where user_id = ?')) {
          snap = await this.fs.collection('payments').where('user_id', '==', String(params[0])).get();
        } else {
          snap = await this.fs.collection('payments').get();
        }
 
        const results = [];
        for (const doc of snap.docs) {
          const pData = doc.data();
          const userDoc = await this.fs.collection('users').doc(pData.user_id).get();
          results.push({
            id: doc.id,
            ...pData,
            full_name: userDoc.exists ? (userDoc.data().full_name || 'No Name') : 'Deleted User',
            email: userDoc.exists ? userDoc.data().email : 'Deleted',
            mobile: userDoc.exists ? (userDoc.data().mobile || '') : 'Deleted'
          });
        }
        results.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        return results;
      }
 
      if (cleanSqlLower.includes('from payments') && !cleanSqlLower.includes('join')) {
        const snap = await this.fs.collection('payments').where('user_id', '==', String(params[0])).get();
        return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }
 
      if (cleanSqlLower.includes('from coin_transactions ct') && cleanSqlLower.includes('join users u')) {
        const snap = await this.fs.collection('coin_transactions').get();
        const results = [];
        for (const doc of snap.docs) {
          const ctData = doc.data();
          const userDoc = await this.fs.collection('users').doc(ctData.user_id).get();
          results.push({
            id: doc.id,
            ...ctData,
            user_email: userDoc.exists ? userDoc.data().email : 'Deleted',
            user_name: userDoc.exists ? (userDoc.data().full_name || 'No Name') : 'Deleted User'
          });
        }
        results.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        return results;
      }

      if (cleanSqlLower.includes('from users u') && cleanSqlLower.includes('left join profiles p')) {
        const usersSnap = await this.fs.collection('users').get();
        const profilesSnap = await this.fs.collection('profiles').get();
        const paymentsSnap = await this.fs.collection('payments').get();

        const profilesMap = {};
        profilesSnap.forEach(doc => {
          if (doc.data().user_id !== undefined && doc.data().user_id !== null) {
            profilesMap[String(doc.data().user_id)] = doc.data();
          }
          profilesMap[doc.id] = doc.data();
        });

        const paymentCounts = {};
        paymentsSnap.forEach(doc => {
          const uid = doc.data().user_id;
          paymentCounts[uid] = (paymentCounts[uid] || 0) + 1;
        });

        let users = [];
        usersSnap.forEach(doc => {
          const uData = doc.data();
          if (uData.role === 'admin') return; // Exclude admins as per where condition

          const pData = profilesMap[doc.id] || {};
          users.push({
            id: doc.id,
            email: uData.email,
            full_name: uData.full_name,
            mobile: uData.mobile,
            role: uData.role,
            created_at: uData.created_at,
            passing_year: pData.passing_year || null,
            total_marks: pData.total_marks || null,
            percentage: pData.percentage || null,
            category: pData.category || null,
            diploma_status: pData.diploma_status || null,
            diploma_college: pData.diploma_college || null,
            paymentCount: paymentCounts[doc.id] || 0
          });
        });

        const matchOrder = cleanSql.match(/order by (.+)$/i);
        if (matchOrder) {
          const orderByField = matchOrder[1].toLowerCase();
          const isAsc = orderByField.includes(' asc');
          
          if (orderByField.includes('percentage') || orderByField.includes('marks')) {
            users.sort((a, b) => {
              const valA = a.percentage || 0;
              const valB = b.percentage || 0;
              return isAsc ? valA - valB : valB - valA;
            });
          } else if (orderByField.includes('passing_year')) {
            users.sort((a, b) => {
              const valA = a.passing_year || 0;
              const valB = b.passing_year || 0;
              return isAsc ? valA - valB : valB - valA;
            });
          } else if (orderByField.includes('payments')) {
            users.sort((a, b) => {
              return isAsc ? a.paymentCount - b.paymentCount : b.paymentCount - a.paymentCount;
            });
          } else {
            users.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
          }
        } else {
          users.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        }

        return users;
      }

      if (cleanSqlLower.includes('from users') && cleanSqlLower.includes("role != 'admin'")) {
        const snap = await this.fs.collection('users').where('role', '!=', 'admin').get();
        return snap.docs.map(doc => ({ email: doc.data().email }));
      }

      if (cleanSqlLower.includes('from users') && cleanSqlLower.includes("role = 'admin'")) {
        const snap = await this.fs.collection('users').where('role', '==', 'admin').get();
        return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }

      if (cleanSqlLower.includes('from chat_sessions')) {
        const snap = await this.fs.collection('chat_sessions')
          .where('user_id', '==', String(params[0]))
          .get();
        const results = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        results.sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0));
        return results;
      }

      if (cleanSqlLower.includes('from chat_messages')) {
        const snap = await this.fs.collection('chat_messages')
          .where('session_id', '==', String(params[0]))
          .where('user_id', '==', String(params[1]))
          .get();
        const results = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        results.sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));
        return results;
      }

      if (cleanSqlLower.includes('from announcements')) {
        const snap = await this.fs.collection('announcements').get();
        let results = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        if (cleanSqlLower.includes('where is_active = 1') || cleanSqlLower.includes('is_active = 1')) {
          results = results.filter(a => a.is_active === 1 || a.is_active === true || a.is_active === '1');
        }
        results.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        return results;
      }

      throw new Error(`Unsupported SQL SELECT query in all(): ${sql}`);
    } catch (error) {
      console.error(`Firestore all() error for SQL "${sql}":`, error);
      throw error;
    }
  }

  async exec(sql) {
    console.log(`[FIRESTORE EXEC NO-OP] ${sql}`);
    return true;
  }
}

let dbInstance = null;

export async function getDb() {
  if (dbInstance) return dbInstance;

  const hasFirebase = !!(
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  );

  if (hasFirebase) {
    try {
      console.log('Firebase credentials detected. Initializing Cloud Firestore database...');
      const privateKey = process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');
      
      // Prevent multiple initializations of Firebase Admin
      if (admin.apps.length === 0) {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: privateKey,
          })
        });
      }
      
      const firestore = admin.firestore();
      dbInstance = new FirestoreAdapter(firestore);
      
      // Auto seed admin user if not present
      const adminEmail = 'shubham1834landge@gmail.com';
      const snap = await firestore.collection('users').where('email', '==', adminEmail).get();
      if (snap.empty) {
        console.log('Seeding Primary System Admin in Firestore...');
        const adminPassHash = '$2a$12$HdGNTp0pOZuFJd3H.Y9N0OzQb9.yReuaUb/ooXKjZXojPMgbAgT9i'; // standard bcrypt output
        await firestore.collection('users').add({
          email: adminEmail,
          password_hash: adminPassHash,
          full_name: 'System Admin',
          mobile: '0000000000',
          role: 'admin',
          created_at: new Date().toISOString()
        });
        console.log('Admin user created successfully in Firestore!');
      }

      return dbInstance;
    } catch (firebaseErr) {
      console.error('Failed to initialize Firebase Admin SDK. Falling back to SQLite:', firebaseErr);
    }
  }

  console.log('Firebase credentials not set. Falling back to local SQLite database...');
  const dbFile = path.join(__dirname, 'data.sqlite');
  
  const sqliteDb = await open({
    filename: dbFile,
    driver: sqlite3.Database
  });

  // Ensure tables and structures exist
  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT,
    mobile TEXT,
    referred_by INTEGER,
    referral_code TEXT UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`);

  const cols = await sqliteDb.all("PRAGMA table_info(users)");
  const names = cols.map(c => c.name);
  if (!names.includes('full_name')) {
    await sqliteDb.exec("ALTER TABLE users ADD COLUMN full_name TEXT");
  }
  if (!names.includes('mobile')) {
    await sqliteDb.exec("ALTER TABLE users ADD COLUMN mobile TEXT");
  }
  if (!names.includes('referred_by')) {
    await sqliteDb.exec("ALTER TABLE users ADD COLUMN referred_by INTEGER");
  }
  if (!names.includes('referral_code')) {
    await sqliteDb.exec("ALTER TABLE users ADD COLUMN referral_code TEXT");
    await sqliteDb.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_referral_code ON users(referral_code)");
  }
  if (!names.includes('role')) {
    await sqliteDb.exec("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user'");
  }
  if (!names.includes('session_id')) {
    await sqliteDb.exec("ALTER TABLE users ADD COLUMN session_id TEXT");
  }

  // Seed Admin User for SQLite
  const adminEmail = 'shubham1834landge@gmail.com';
  const adminUser = await sqliteDb.get('SELECT * FROM users WHERE email = ?', adminEmail);
  if (!adminUser) {
    // Shu1834bham@ hash
    const adminPassHash = '$2a$12$HdGNTp0pOZuFJd3H.Y9N0OzQb9.yReuaUb/ooXKjZXojPMgbAgT9i';
    await sqliteDb.run(
      'INSERT INTO users (email, password_hash, full_name, mobile, role) VALUES (?, ?, ?, ?, ?)',
      [adminEmail, adminPassHash, 'System Admin', '0000000000', 'admin']
    );
    console.log('Admin user created in SQLite: ' + adminEmail);
  }

  // Other Tables
  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS profiles (
    user_id INTEGER PRIMARY KEY,
    diploma_college TEXT,
    diploma_status TEXT,
    passing_year INTEGER,
    dob TEXT,
    total_marks INTEGER,
    obtained_marks INTEGER,
    percentage REAL,
    category TEXT,
    gender TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`);

  const colsProfiles = await sqliteDb.all("PRAGMA table_info(profiles)");
  const namesProfiles = colsProfiles.map(c => c.name);
  if (!namesProfiles.includes('dob')) {
    await sqliteDb.exec("ALTER TABLE profiles ADD COLUMN dob TEXT");
  }
  if (!namesProfiles.includes('diploma_status')) {
    await sqliteDb.exec("ALTER TABLE profiles ADD COLUMN diploma_status TEXT");
  }
  if (!namesProfiles.includes('passing_year')) {
    await sqliteDb.exec("ALTER TABLE profiles ADD COLUMN passing_year INTEGER");
  }

  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS password_resets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token TEXT UNIQUE NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`);

  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS email_otps (
    email TEXT PRIMARY KEY,
    otp TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`);

  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    plan_name TEXT NOT NULL,
    amount INTEGER NOT NULL,
    currency TEXT NOT NULL,
    razorpay_order_id TEXT,
    razorpay_payment_id TEXT,
    payment_method TEXT NOT NULL DEFAULT 'razorpay',
    status TEXT NOT NULL DEFAULT 'completed',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`);

  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS referral_rewards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    referrer_id INTEGER NOT NULL,
    referred_user_id INTEGER NOT NULL,
    reward_points INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(referrer_id, referred_user_id)
  );`);

  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS user_coins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    coins INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id),
    UNIQUE(user_id)
  );`);

  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS coin_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    type TEXT NOT NULL,
    description TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`);

  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS daily_chat_counts (
    user_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, date)
  );`);

  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS option_form_counts (
    user_id INTEGER NOT NULL,
    date TEXT NOT NULL DEFAULT '',
    generation_count INTEGER NOT NULL DEFAULT 0,
    download_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, date)
  );`);

  try {
    await sqliteDb.exec("ALTER TABLE option_form_counts ADD COLUMN date TEXT NOT NULL DEFAULT '';");
  } catch (e) {
    // Column already exists or primary key handles date
  }

  try {
    const colsOptionForm = await sqliteDb.all("PRAGMA table_info(option_form_counts)");
    const pkCols = colsOptionForm.filter(c => c.pk > 0);
    if (pkCols.length === 1 && pkCols[0].name === 'user_id') {
      await sqliteDb.exec(`
        CREATE TABLE IF NOT EXISTS option_form_counts_new (
          user_id INTEGER NOT NULL,
          date TEXT NOT NULL DEFAULT '',
          generation_count INTEGER NOT NULL DEFAULT 0,
          download_count INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now')),
          PRIMARY KEY (user_id, date)
        );
        INSERT OR IGNORE INTO option_form_counts_new (user_id, date, generation_count, download_count, created_at, updated_at)
        SELECT user_id, date, generation_count, download_count, created_at, updated_at FROM option_form_counts;
        DROP TABLE option_form_counts;
        ALTER TABLE option_form_counts_new RENAME TO option_form_counts;
      `);
    }
  } catch (e) {
    console.error('Error migrating option_form_counts schema:', e);
  }

  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link_url TEXT,
    link_label TEXT,
    badge_text TEXT DEFAULT 'IMPORTANT',
    is_active INTEGER DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`);

  const colsAnnouncements = await sqliteDb.all("PRAGMA table_info(announcements)");
  const namesAnnouncements = colsAnnouncements.map(c => c.name);
  if (!namesAnnouncements.includes('link_url')) {
    await sqliteDb.exec("ALTER TABLE announcements ADD COLUMN link_url TEXT");
  }
  if (!namesAnnouncements.includes('link_label')) {
    await sqliteDb.exec("ALTER TABLE announcements ADD COLUMN link_label TEXT");
  }
  if (!namesAnnouncements.includes('badge_text')) {
    await sqliteDb.exec("ALTER TABLE announcements ADD COLUMN badge_text TEXT DEFAULT 'IMPORTANT'");
  }
  if (!namesAnnouncements.includes('is_active')) {
    await sqliteDb.exec("ALTER TABLE announcements ADD COLUMN is_active INTEGER DEFAULT 1");
  }

  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS chat_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );`);

  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );`);

  await sqliteDb.exec(`CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`);

  dbInstance = new CachedDbWrapper(sqliteDb);
  return dbInstance;
}

class CachedDbWrapper {
  constructor(db) {
    this.db = db;
    this.cache = new Map();
  }

  // Allow accessing properties of original db (like db.fs)
  get fs() {
    return this.db.fs;
  }

  // Clear cache for a specific user ID
  invalidate(userId) {
    if (!userId) return;
    const strUserId = String(userId);
    for (const key of this.cache.keys()) {
      if (key.includes(`:${strUserId}`) || key.endsWith(`:${strUserId}`)) {
        this.cache.delete(key);
      }
    }
  }

  async get(sql, params = []) {
    const cleanSql = sql.replace(/\s+/g, ' ').trim();
    const cleanSqlLower = cleanSql.toLowerCase();

    // Check if query is cacheable (user or profile by ID)
    const isUserQuery = cleanSqlLower.includes('from users') && cleanSqlLower.includes('where id = ?');
    const isProfileQuery = cleanSqlLower.includes('from profiles') && cleanSqlLower.includes('where user_id = ?');

    if (isUserQuery || isProfileQuery) {
      const userId = params[0];
      if (userId) {
        const cacheKey = `${cleanSqlLower}:${userId}`;
        const cached = this.cache.get(cacheKey);
        if (cached && (Date.now() - cached.timestamp < 120000)) { // 2 min TTL
          return cached.data;
        }
        const data = await this.db.get(sql, params);
        this.cache.set(cacheKey, { data, timestamp: Date.now() });
        return data;
      }
    }

    return this.db.get(sql, params);
  }

  async all(sql, params = []) {
    const cleanSql = sql.replace(/\s+/g, ' ').trim();
    const cleanSqlLower = cleanSql.toLowerCase();

    // Check if query is cacheable (payments by user ID)
    const isPaymentsQuery = cleanSqlLower.includes('from payments') && cleanSqlLower.includes('where user_id = ?');

    if (isPaymentsQuery) {
      const userId = params[0];
      if (userId) {
        const cacheKey = `${cleanSqlLower}:${userId}`;
        const cached = this.cache.get(cacheKey);
        if (cached && (Date.now() - cached.timestamp < 120000)) { // 2 min TTL
          return cached.data;
        }
        const data = await this.db.all(sql, params);
        this.cache.set(cacheKey, { data, timestamp: Date.now() });
        return data;
      }
    }

    return this.db.all(sql, params);
  }

  async run(sql, params = []) {
    const cleanSql = sql.replace(/\s+/g, ' ').trim();
    const cleanSqlLower = cleanSql.toLowerCase();

    let targetUserId = null;

    if (cleanSqlLower.includes('users') || cleanSqlLower.includes('profiles') || cleanSqlLower.includes('payments')) {
      if (cleanSqlLower.includes('where id = ?') || cleanSqlLower.includes('where user_id = ?')) {
        targetUserId = params[params.length - 1]; // last parameter in update
      } else if (cleanSqlLower.includes('into profiles') || cleanSqlLower.includes('into payments')) {
        targetUserId = params[0]; // first parameter in insert
      }
    }

    const result = await this.db.run(sql, params);

    if (cleanSqlLower.includes('into users') && result && result.lastID) {
      targetUserId = result.lastID;
    }

    if (targetUserId) {
      this.invalidate(targetUserId);
    } else {
      this.cache.clear();
    }

    return result;
  }

  async exec(sql) {
    this.cache.clear();
    return this.db.exec(sql);
  }
}

export async function getSetting(key, defaultValue, db) {
  // Extract underlying db if wrapped
  const actualDb = db.db || db;
  if (actualDb.fs) {
    const doc = await actualDb.fs.collection('settings').doc(key).get();
    if (doc.exists) {
      return doc.data().value;
    }
    return defaultValue;
  } else {
    const row = await actualDb.get('SELECT value FROM settings WHERE key = ?', key);
    return row ? row.value : defaultValue;
  }
}

export async function setSetting(key, value, db) {
  const actualDb = db.db || db;
  if (actualDb.fs) {
    await actualDb.fs.collection('settings').doc(key).set({
      key,
      value,
      updated_at: new Date().toISOString()
    });
  } else {
    await actualDb.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
  }
}
